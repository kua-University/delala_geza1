const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'rentals',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password'
});

const query = (text, params) => pool.query(text, params);
const getClient = () => pool.connect();

const connect = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      property_id INTEGER REFERENCES properties(id),
      user_id INTEGER,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      total_price DECIMAL(10,2) NOT NULL,
      guest_count INTEGER,
      guest_name VARCHAR(255),
      guest_phone VARCHAR(50),
      status VARCHAR(50) DEFAULT 'confirmed',
      created_at TIMESTAMP DEFAULT NOW(),
      cancelled_at TIMESTAMP
    )
  `);
  console.log('Bookings table ready');
};

module.exports = { query, getClient, connect };