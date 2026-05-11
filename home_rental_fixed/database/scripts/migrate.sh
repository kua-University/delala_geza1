#!/bin/bash
# database/scripts/migrate.sh
# Run all database migrations

set -e

echo "🚀 Starting database migrations..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Database connection
DB_HOST=${DB_HOST:-postgres}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-rentals}
DB_USER=${DB_USER:-postgres}
DB_PASSWORD=${DB_PASSWORD:-password}

export PGPASSWORD=$DB_PASSWORD

# Create migrations table if not exists
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME << EOF
CREATE TABLE IF NOT EXISTS migrations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    applied_at TIMESTAMP DEFAULT NOW()
);
EOF

# Run migrations
for migration in $(ls migrations/*.sql | sort); do
    migration_name=$(basename "$migration")
    
    # Check if already applied
    already_applied=$(psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM migrations WHERE name='$migration_name'" | xargs)
    
    if [ "$already_applied" -eq "0" ]; then
        echo -e "${YELLOW}Applying: $migration_name${NC}"
        psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$migration"
        psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "INSERT INTO migrations (name) VALUES ('$migration_name')"
        echo -e "${GREEN}✓ Applied: $migration_name${NC}"
    else
        echo -e "⊘ Skipping: $migration_name (already applied)"
    fi
done

echo -e "${GREEN}✅ All migrations completed!${NC}"

unset PGPASSWORD