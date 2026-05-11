const Property = require('../models/Property');
const db = require('../db/postgres');

exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 20, city, minPrice, maxPrice } = req.query;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM properties WHERE 1=1';
    const params = [];
    let paramIndex = 1;
    
    if (city) {
      query += ` AND city = $${paramIndex++}`;
      params.push(city);
    }
    if (minPrice) {
      query += ` AND price >= $${paramIndex++}`;
      params.push(minPrice);
    }
    if (maxPrice) {
      query += ` AND price <= $${paramIndex++}`;
      params.push(maxPrice);
    }
    
    query += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);
    
    const result = await db.query(query, params);
    res.json({ success: true, data: result.rows, pagination: { page, limit } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM properties WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { title, description, price, address, city, bedrooms, bathrooms, area_sqm, images, latitude, longitude } = req.body;
    const landlordId = req.headers['x-user-id'];
    
    const result = await db.query(
      `INSERT INTO properties (title, description, price, address, city, bedrooms, bathrooms, area_sqm, images, location, landlord_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, ST_SetSRID(ST_MakePoint($10, $11), 4326), $12)
       RETURNING *`,
      [title, description, price, address, city, bedrooms, bathrooms, area_sqm, images, longitude, latitude, landlordId]
    );
    
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { price } = req.body;
    
    // DB-06: Audit logging for price changes
    const oldProperty = await db.query('SELECT price FROM properties WHERE id = $1', [id]);
    
    const result = await db.query(
      'UPDATE properties SET price = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [price, id]
    );
    
    if (oldProperty.rows[0] && oldProperty.rows[0].price !== price) {
      await db.query(
        `INSERT INTO property_audit_log (property_id, changed_by, old_price, new_price, ip_address)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, req.headers['x-user-id'], oldProperty.rows[0].price, price, req.ip]
      );
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.delete = async (req, res) => {
  try {
    await db.query('DELETE FROM properties WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Property deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};