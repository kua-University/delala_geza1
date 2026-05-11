const db = require('../db/postgres');

class Property {
  static async findAll(filters = {}, pagination = { page: 1, limit: 20 }) {
    const offset = (pagination.page - 1) * pagination.limit;
    let query = 'SELECT * FROM properties WHERE 1=1';
    const params = [];
    let idx = 1;
    
    if (filters.city) {
      query += ` AND city = $${idx++}`;
      params.push(filters.city);
    }
    if (filters.minPrice) {
      query += ` AND price >= $${idx++}`;
      params.push(filters.minPrice);
    }
    if (filters.maxPrice) {
      query += ` AND price <= $${idx++}`;
      params.push(filters.maxPrice);
    }
    if (filters.bedrooms) {
      query += ` AND bedrooms = $${idx++}`;
      params.push(filters.bedrooms);
    }
    
    query += ` ORDER BY created_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(pagination.limit, offset);
    
    const result = await db.query(query, params);
    return result.rows;
  }
  
  static async findById(id) {
    const result = await db.query('SELECT * FROM properties WHERE id = $1', [id]);
    return result.rows[0];
  }
  
  static async create(data, landlordId) {
    const { title, description, price, address, city, bedrooms, bathrooms, area_sqm, images, latitude, longitude } = data;
    const result = await db.query(
      `INSERT INTO properties (title, description, price, address, city, bedrooms, bathrooms, area_sqm, images, location, landlord_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, ST_SetSRID(ST_MakePoint($10, $11), 4326), $12)
       RETURNING *`,
      [title, description, price, address, city, bedrooms, bathrooms, area_sqm, images, longitude, latitude, landlordId]
    );
    return result.rows[0];
  }
}

module.exports = Property;