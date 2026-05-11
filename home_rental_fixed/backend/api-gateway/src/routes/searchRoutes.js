const express = require('express');
const rateLimiter = require('../middleware/rateLimiter');
const router = express.Router();

const PROPERTY_SERVICE_URL = process.env.PROPERTY_SERVICE_URL || 'http://property-service:3002';

// BK-06: Rate limiting on search (100 per minute)
router.get('/', rateLimiter.search, async (req, res) => {
  try {
    const { q, lat, lng, radius, minPrice, maxPrice, bedrooms } = req.query;
    const url = new URL(`${PROPERTY_SERVICE_URL}/search`);
    Object.entries({ q, lat, lng, radius, minPrice, maxPrice, bedrooms }).forEach(([k, v]) => {
      if (v) url.searchParams.append(k, v);
    });
    
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router; 