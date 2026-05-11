#!/bin/bash
# scripts/setup.sh - Initial project setup

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}Setting up Rental Platform...${NC}"

# Check prerequisites
command -v docker &>/dev/null || { echo "Docker is required"; exit 1; }
command -v node &>/dev/null || { echo "Node.js is required"; exit 1; }

# Copy environment file
if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${YELLOW}Created .env file. Please edit it with your passwords.${NC}"
fi

# Install backend dependencies
echo "Installing backend dependencies..."
for service in api-gateway property-service booking-service auth-service; do
    cd "backend/01-$service"
    npm install
    cd ../..
done

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd frontend && npm install && cd ..

# Create necessary directories
mkdir -p logs
mkdir -p data/postgres
mkdir -p data/elasticsearch

echo -e "${GREEN}Setup complete! Run 'docker-compose up -d' to start.${NC}"