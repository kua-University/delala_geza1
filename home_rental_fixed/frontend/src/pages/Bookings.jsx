import React, { useState, useEffect } from 'react';
import LoadingState from '../components/LoadingState';
import api from '../services/api';
import './Bookings.css';

function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await api.get('/bookings/my');
      setBookings(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (id) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      try {
        await api.patch(`/bookings/${id}/cancel`);
        fetchBookings();
        alert('Booking cancelled successfully');
      } catch (error) {
        alert('Failed to cancel booking');
      }
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="bookings-page">
      <div className="container">
        <h1>My Bookings</h1>
        
        {bookings.length === 0 ? (
          <div className="empty-state">
            <p>You have no bookings yet.</p>
            <a href="/" className="btn btn-primary">Start Searching</a>
          </div>
        ) : (
          <div className="bookings-list">
            {bookings.map(booking => (
              <div key={booking.id} className="booking-card">
                <img 
                  src={booking.property_images?.[0] || '/placeholder.jpg'} 
                  alt={booking.property_title}
                  className="booking-image"
                />
                <div className="booking-info">
                  <h3>{booking.property_title}</h3>
                  <p className="location">📍 {booking.city}</p>
                  <div className="dates">
                    <span>📅 {new Date(booking.start_date).toLocaleDateString()}</span>
                    <span>→</span>
                    <span>{new Date(booking.end_date).toLocaleDateString()}</span>
                  </div>
                  <p className="guests">👥 {booking.guest_count} guests</p>
                  <p className="total">Total: ${booking.total_price}</p>
                  <span className={`status ${booking.status}`}>
                    {booking.status}
                  </span>
                </div>
                {booking.status === 'confirmed' && (
                  <button 
                    className="cancel-btn"
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Bookings;