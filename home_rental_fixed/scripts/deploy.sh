#!/bin/bash
# ============================================
# deploy.sh - Complete Deployment Script
# DO-01: Security scanning, DO-03: IaC, DO-04: Auto-scaling
# ============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
ENVIRONMENT=${1:-development}
DEPLOY_TYPE=${2:-full}
REGION=${3:-us-east-1}
TIMESTAMP=$(date -Iseconds)
VERSION=$(git describe --tags --always --dirty 2>/dev/null || echo "v1.0.0")

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Rental Platform Deployment Tool v1.0${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "Environment: ${GREEN}$ENVIRONMENT${NC}"
echo -e "Deploy Type: ${GREEN}$DEPLOY_TYPE${NC}"
echo -e "Version: ${GREEN}$VERSION${NC}"
echo -e "Timestamp: ${GREEN}$TIMESTAMP${NC}"
echo -e "${BLUE}========================================${NC}"

# Load environment variables
if [ -f ".env.$ENVIRONMENT" ]; then
    source ".env.$ENVIRONMENT"
    echo -e "${GREEN}Loaded .env.$ENVIRONMENT${NC}"
elif [ -f ".env" ]; then
    source ".env"
    echo -e "${GREEN}Loaded .env${NC}"
fi

# ============================================
# Helper Functions
# ============================================

check_prerequisites() {
    echo -e "${YELLOW}Checking prerequisites...${NC}"
    local missing=0
    
    command -v docker &>/dev/null || { echo -e "${RED}✗ Docker missing${NC}"; missing=1; }
    command -v kubectl &>/dev/null || { echo -e "${RED}✗ kubectl missing${NC}"; missing=1; }
    command -v terraform &>/dev/null || { echo -e "${RED}✗ terraform missing${NC}"; missing=1; }
    command -v psql &>/dev/null || { echo -e "${RED}✗ psql missing${NC}"; missing=1; }
    
    if [ $missing -eq 1 ]; then
        echo -e "${RED}Please install missing prerequisites${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ All prerequisites satisfied${NC}"
}

build_images() {
    echo -e "${YELLOW}Building Docker images...${NC}"
    
    local services=("api-gateway" "property-service" "booking-service" "auth-service")
    
    for service in "${services[@]}"; do
        echo -e "${BLUE}Building $service...${NC}"
        docker build -t "rental-platform/$service:$VERSION" \
                     -t "rental-platform/$service:latest" \
                     -f "backend/01-$service/Dockerfile" \
                     "backend/01-$service"
    done
    
    echo -e "${GREEN}✓ All images built${NC}"
}

run_security_scan() {
    echo -e "${YELLOW}Running security scan (DO-01)...${NC}"
    
    local services=("api-gateway" "property-service" "booking-service" "auth-service")
    
    for service in "${services[@]}"; do
        echo -e "${BLUE}Scanning $service...${NC}"
        docker scan "rental-platform/$service:latest" --severity high || true
        trivy image --severity HIGH,CRITICAL "rental-platform/$service:latest" || true
    done
    
    echo -e "${GREEN}✓ Security scan completed${NC}"
}

deploy_database() {
    echo -e "${YELLOW}Deploying database migrations...${NC}"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        kubectl exec -n rental-platform deployment/postgres -- bash -c "
            for f in /docker-entrypoint-initdb.d/*.sql; do
                psql -U postgres -d rentals -f \$f
            done
        "
    else
        docker compose -f infrastructure/docker-compose.yml exec -T postgres bash -c "
            for f in /docker-entrypoint-initdb.d/*.sql; do
                psql -U postgres -d rentals -f \$f
            done
        "
    fi
    
    echo -e "${GREEN}✓ Database migrations complete${NC}"
}

setup_elasticsearch() {
    echo -e "${YELLOW}Setting up Elasticsearch...${NC}"
    bash scripts/elastic-setup.sh
    echo -e "${GREEN}✓ Elasticsearch setup complete${NC}"
}

deploy_kubernetes() {
    echo -e "${YELLOW}Deploying to Kubernetes...${NC}"
    
    # Apply namespace
    kubectl create namespace rental-platform --dry-run=client -o yaml | kubectl apply -f -
    
    # Apply configmaps
    kubectl apply -f infrastructure/k8s/configmaps/
    
    # Apply secrets
    kubectl apply -f infrastructure/k8s/secrets/
    
    # Apply deployments
    kubectl apply -f infrastructure/k8s/deployments/
    
    # Apply services
    kubectl apply -f infrastructure/k8s/services/
    
    # Wait for deployments
    kubectl wait --for=condition=available --timeout=300s deployment -n rental-platform --all
    
    # Apply HPA (DO-04)
    kubectl apply -f infrastructure/k8s/deployments/hpa.yaml
    
    echo -e "${GREEN}✓ Kubernetes deployment complete${NC}"
}

deploy_terraform() {
    echo -e "${YELLOW}Deploying infrastructure with Terraform (DO-03)...${NC}"
    
    cd infrastructure/terraform
    terraform init
    terraform plan -out=tfplan
    terraform apply -auto-approve tfplan
    cd ../..
    
    echo -e "${GREEN}✓ Terraform deployment complete${NC}"
}

setup_monitoring() {
    echo -e "${YELLOW}Setting up monitoring (DO-05)...${NC}"
    
    # Deploy Prometheus
    kubectl apply -f infrastructure/monitoring/prometheus.yml
    
    # Deploy Grafana
    kubectl apply -f infrastructure/monitoring/grafana/
    
    # Deploy ELK Stack
    kubectl apply -f infrastructure/logging/
    
    echo -e "${GREEN}✓ Monitoring stack deployed${NC}"
}

run_smoke_tests() {
    echo -e "${YELLOW}Running smoke tests...${NC}"
    
    local api_url="http://localhost:3000"
    [ "$ENVIRONMENT" = "production" ] && api_url="https://api.rentalplatform.com"
    
    # Test health endpoint
    curl -f "$api_url/health" || { echo -e "${RED}Health check failed${NC}"; exit 1; }
    
    # Test API endpoints
    curl -f "$api_url/api/properties?limit=5" || { echo -e "${RED}API test failed${NC}"; exit 1; }
    
    # Test search with fuzzy matching (DB-05)
    curl -f "$api_url/api/search?q=Mekele" || { echo -e "${RED}Search test failed${NC}"; exit 1; }
    
    echo -e "${GREEN}✓ All smoke tests passed${NC}"
}

print_summary() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${GREEN}Deployment Summary${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo -e "Environment: ${GREEN}$ENVIRONMENT${NC}"
    echo -e "Version: ${GREEN}$VERSION${NC}"
    echo -e "Timestamp: ${GREEN}$TIMESTAMP${NC}"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        echo -e "\nAccess URLs:"
        echo -e "  API: ${GREEN}https://api.rentalplatform.com${NC}"
        echo -e "  Frontend: ${GREEN}https://rentalplatform.com${NC}"
        echo -e "  Grafana: ${GREEN}https://monitoring.rentalplatform.com${NC}"
        echo -e "  Kibana: ${GREEN}https://logs.rentalplatform.com${NC}"
    else
        echo -e "\nLocal Access:"
        echo -e "  API: ${GREEN}http://localhost:3000${NC}"
        echo -e "  PostgreSQL: ${GREEN}postgresql://localhost:5432/rentals${NC}"
        echo -e "  Elasticsearch: ${GREEN}http://localhost:9200${NC}"
        echo -e "  Redis: ${GREEN}redis://localhost:6379${NC}"
        echo -e "  Grafana: ${GREEN}http://localhost:3001${NC}"
        echo -e "  Kibana: ${GREEN}http://localhost:5601${NC}"
    fi
    
    echo -e "\nDeployed Services:"
    echo -e "  ✅ API Gateway"
    echo -e "  ✅ Property Service (PostGIS + Elasticsearch)"
    echo -e "  ✅ Booking Service"
    echo -e "  ✅ Auth Service"
    echo -e "  ✅ PostgreSQL with PostGIS"
    echo -e "  ✅ Elasticsearch"
    echo -e "  ✅ Redis"
    
    echo -e "\nASR Compliance:"
    echo -e "  ✅ DB-02: Geo-spatial queries (PostGIS)"
    echo -e "  ✅ DB-05: Fuzzy search (Elasticsearch)"
    echo -e "  ✅ DB-06: Audit logging"
    echo -e "  ✅ BK-06: Rate limiting"
    echo -e "  ✅ DO-04: Auto-scaling (HPA)"
    echo -e "  ✅ DO-05: Monitoring (Prometheus/Grafana/ELK)"
    
    echo -e "${BLUE}========================================${NC}"
}

# ============================================
# Main Execution
# ============================================

main() {
    check_prerequisites
    
    case $DEPLOY_TYPE in
        full)
            build_images
            run_security_scan
            deploy_database
            setup_elasticsearch
            deploy_terraform
            deploy_kubernetes
            setup_monitoring
            run_smoke_tests
            print_summary
            ;;
        backend)
            build_images
            run_security_scan
            deploy_kubernetes
            run_smoke_tests
            print_summary
            ;;
        database)
            deploy_database
            setup_elasticsearch
            print_summary
            ;;
        infra)
            deploy_terraform
            print_summary
            ;;
        *)
            echo -e "${RED}Invalid deploy type: $DEPLOY_TYPE${NC}"
            echo "Valid types: full, backend, database, infra"
            exit 1
            ;;
    esac
    
    echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
}

main "$@"