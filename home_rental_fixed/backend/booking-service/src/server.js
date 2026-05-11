const express = require('express');
const bookingController = require('./controllers/bookingController');
const db = require('./db/postgres');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'booking-service' });
});

// DB-01: ACID compliant booking transactions
app.post('/bookings', bookingController.create);
app.get('/bookings/user/:userId', bookingController.getByUser);
app.get('/bookings/property/:propertyId', bookingController.getByProperty);
app.patch('/bookings/:id/cancel', bookingController.cancel);

app.listen(PORT, () => {
  console.log(`Booking Service running on port ${PORT}`);
  db.connect();
});