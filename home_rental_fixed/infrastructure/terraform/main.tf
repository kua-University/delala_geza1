# DO-03: Infrastructure as Code
terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.23"
    }
  }
  backend "s3" {
    bucket         = "rental-platform-terraform-state"
    key            = "terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region
}

# VPC
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags = { Name = "rental-platform-vpc" }
}

# EKS Cluster
resource "aws_eks_cluster" "main" {
  name     = "rental-platform-eks"
  role_arn = aws_iam_role.eks_cluster.arn
  version  = "1.28"

  vpc_config {
    subnet_ids = aws_subnet.public[*].id
  }
}

# RDS PostgreSQL with PostGIS
resource "aws_db_instance" "postgres" {
  identifier     = "rental-platform-postgres"
  engine         = "postgres"
  engine_version = "15.3"
  instance_class = "db.t3.large"
  
  allocated_storage     = 100
  storage_encrypted     = true
  
  db_name  = "rentals"
  username = var.db_username
  password = var.db_password
  
  backup_retention_period = 30
  multi_az               = true
  
  tags = { Name = "rental-platform-postgres" }
}

# ElastiCache for Redis
resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = "rental-platform-redis"
  description         = "Redis cache for rental platform"
  engine              = "redis"
  engine_version      = "7.0"
  node_type           = "cache.t3.micro"
  num_cache_clusters  = 2
  
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
}

# OpenSearch (managed Elasticsearch)
resource "aws_opensearch_domain" "main" {
  domain_name    = "rental-platform-search"
  engine_version = "OpenSearch_2.11"
  
  cluster_config {
    instance_type  = "t3.small.search"
    instance_count = 2
  }
  
  ebs_options {
    ebs_enabled = true
    volume_size = 100
  }
  
  encrypt_at_rest {
    enabled = true
  }
}

# ECR Repositories
resource "aws_ecr_repository" "services" {
  for_each = toset(["api-gateway", "property-service", "booking-service", "auth-service"])
  name = "rental-platform/${each.value}"
}

output "eks_cluster_endpoint" {
  value = aws_eks_cluster.main.endpoint
}

output "rds_endpoint" {
  value = aws_db_instance.postgres.endpoint
  sensitive = true
}