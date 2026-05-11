# Rental Platform - Ethiopia's Property Rental Marketplace

[![CI/CD](https://github.com/rental-platform/backend/actions/workflows/deploy-backend.yml/badge.svg)](https://github.com/rental-platform/backend/actions)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## 🏠 Overview

A comprehensive property rental platform serving Ethiopian cities, featuring:
- **Geo-spatial search** with PostGIS (DB-02)
- **Fuzzy search** for handling typos like "Mekele" vs "Mekelle" (DB-05)
- **Audit logging** for price change tracking (DB-06)
- **Rate limiting** for API protection (BK-06)
- **Auto-scaling** Kubernetes infrastructure (DO-04)
- **Centralized monitoring** with Prometheus/Grafana/ELK (DO-05)

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+
- PostgreSQL 15+ with PostGIS
- Elasticsearch 8.x

### Run with Docker Compose

```bash
# Clone repository
git clone https://github.com/rental-platform/backend.git
cd backend

# Copy environment file
cp .env.example .env
# Edit .env with your passwords

# Start all services
docker-compose -f infrastructure/docker-compose.yml up -d

# Run database migrations
./scripts/deploy.sh database

# Setup Elasticsearch with fuzzy search
./scripts/elastic-setup.sh

# Access the application
open http://localhost:3000