const express = require('express');
const jwtAuth = require('../middleware/jwtAuth');
const router = express.Router();

const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || 'http://booking-service:3003';

router.post('/', jwtAuth.verify, async (req, res) => {
  try {
    const response = await fetch(`${BOOKING_SERVICE_URL}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-ID': req.user.id },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/my', jwtAuth.verify, async (req, res) => {
  try {
    const response = await fetch(`${BOOKING_SERVICE_URL}/bookings/user/${req.user.id}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;