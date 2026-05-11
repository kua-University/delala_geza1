const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'rentals',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  max: 20,
  idleTimeoutMillis: 30000
});

const query = (text, params) => pool.query(text, params);

const connect = async () => {
  try {
    await pool.connect();
    console.log('PostgreSQL + PostGIS connected');
    
    // Create PostGIS extension if not exists
    await query('CREATE EXTENSION IF NOT EXISTS postgis');
    
    // Create properties table
    await query(`
      CREATE TABLE IF NOT EXISTS properties (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        address TEXT,
        city VARCHAR(100),
        bedrooms INTEGER,
        bathrooms DECIMAL(3,1),
        area_sqm INTEGER,
        images TEXT[],
        location GEOGRAPHY(POINT, 4326),
        landlord_id INTEGER,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // Create geo-spatial index (DB-02)
    await query('CREATE INDEX IF NOT EXISTS idx_properties_location ON properties USING GIST (location)');
    
    // Create audit log table (DB-06)
    await query(`
      CREATE TABLE IF NOT EXISTS property_audit_log (
        id BIGSERIAL PRIMARY KEY,
        property_id INTEGER REFERENCES properties(id),
        changed_by INTEGER,
        old_price DECIMAL(10,2),
        new_price DECIMAL(10,2),
        changed_at TIMESTAMP DEFAULT NOW(),
        ip_address INET
      )
    `);
    
  } catch (error) {
    console.error('Database connection error:', error);
  }
};

module.exports = { query, connect };