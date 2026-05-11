const db = require('../db/postgres');

class Booking {
  static async create(data, userId) {
    const { propertyId, startDate, endDate, totalPrice, guestCount, guestName, guestPhone } = data;
    const result = await db.query(
      `INSERT INTO bookings (property_id, user_id, start_date, end_date, total_price, guest_count, guest_name, guest_phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [propertyId, userId, startDate, endDate, totalPrice, guestCount, guestName, guestPhone]
    );
    return result.rows[0];
  }
  
  static async findByUser(userId) {
    const result = await db.query(
      `SELECT b.*, p.title, p.city FROM bookings b JOIN properties p ON b.property_id = p.id WHERE b.user_id = $1`,
      [userId]
    );
    return result.rows;
  }
  
  static async findByProperty(propertyId) {
    const result = await db.query(`SELECT * FROM bookings WHERE property_id = $1`, [propertyId]);
    return result.rows;
  }
}

module.exports = Booking;