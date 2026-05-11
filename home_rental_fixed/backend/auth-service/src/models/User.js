const bcrypt = require('bcrypt');
const db = require('../db/postgres');

class User {
  static async create({ email, password, fullName, phone, role = 'tenant' }) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id, email, full_name, role, phone`,
      [email, hashedPassword, fullName, phone, role]
    );
    return result.rows[0];
  }
  
  static async findByEmail(email) {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0];
  }
  
  static async verifyPassword(user, password) {
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = User;