const express = require('express');
const jwtAuth = require('../middleware/jwtAuth');
const router = express.Router();

const PROPERTY_SERVICE_URL = process.env.PROPERTY_SERVICE_URL || 'http://property-service:3002';

router.get('/', async (req, res) => {
  try {
    const response = await fetch(`${PROPERTY_SERVICE_URL}/properties${req.url}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const response = await fetch(`${PROPERTY_SERVICE_URL}/properties/${req.params.id}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', jwtAuth.verify, async (req, res) => {
  try {
    const response = await fetch(`${PROPERTY_SERVICE_URL}/properties`, {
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

module.exports = router;