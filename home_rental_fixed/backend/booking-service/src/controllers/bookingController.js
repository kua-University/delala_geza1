const db = require('../db/postgres');

// DB-01: ACID compliant booking with transaction
exports.create = async (req, res) => {
  const client = await db.getClient();
  
  try {
    await client.query('BEGIN');
    
    const { propertyId, startDate, endDate, totalPrice, guestCount, guestName, guestPhone } = req.body;
    const userId = req.headers['x-user-id'];
    
    // Check if property exists
    const property = await client.query('SELECT * FROM properties WHERE id = $1', [propertyId]);
    if (property.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Property not found' });
    }
    
    // Check for overlapping bookings
    const overlap = await client.query(
      `SELECT * FROM bookings 
       WHERE property_id = $1 
       AND status != 'cancelled'
       AND daterange(start_date, end_date, '[]') && daterange($2, $3, '[]')`,
      [propertyId, startDate, endDate]
    );
    
    if (overlap.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ success: false, message: 'Property already booked for these dates' });
    }
    
    // Create booking
    const result = await client.query(
      `INSERT INTO bookings (property_id, user_id, start_date, end_date, total_price, guest_count, guest_name, guest_phone, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'confirmed')
       RETURNING *`,
      [propertyId, userId, startDate, endDate, totalPrice, guestCount, guestName, guestPhone]
    );
    
    await client.query('COMMIT');
    res.status(201).json({ success: true, data: result.rows[0] });
    
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};

exports.getByUser = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT b.*, p.title as property_title, p.city, p.images 
       FROM bookings b 
       JOIN properties p ON b.property_id = p.id 
       WHERE b.user_id = $1 
       ORDER BY b.created_at DESC`,
      [req.params.userId]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getByProperty = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM bookings WHERE property_id = $1 AND status != 'cancelled' ORDER BY start_date`,
      [req.params.propertyId]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.cancel = async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE bookings SET status = 'cancelled', cancelled_at = NOW() 
       WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};