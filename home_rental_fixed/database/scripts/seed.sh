#!/bin/bash
# database/scripts/seed.sh
# Seed database with sample data

set -e

echo "🌱 Seeding database..."

DB_HOST=${DB_HOST:-postgres}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-rentals}
DB_USER=${DB_USER:-postgres}
DB_PASSWORD=${DB_PASSWORD:-password}

export PGPASSWORD=$DB_PASSWORD

# Check if already seeded
SEED_COUNT=$(psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM properties" | xargs)

if [ "$SEED_COUNT" -eq "0" ]; then
    echo "Seeding sample data..."
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f seeds/sample_properties.sql
    echo "✅ Sample data seeded!"
else
    echo "Database already has $SEED_COUNT properties. Skipping seed."
fi

unset PGPASSWORD