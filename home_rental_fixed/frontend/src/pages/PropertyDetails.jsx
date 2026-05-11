import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MapView from '../components/MapView';
import LoadingState from '../components/LoadingState';
import api from '../services/api';
import './PropertyDetails.css';

function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [booking, setBooking] = useState({
    startDate: '',
    endDate: '',
    guestCount: 1,
    guestName: '',
    guestPhone: ''
  });
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    fetchProperty();
  }, [id]);

  const fetchProperty = async () => {
    try {
      const response = await api.get(`/properties/${id}`);
      setProperty(response.data.data);
    } catch (error) {
      console.error('Failed to fetch property:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    
    try {
      const start = new Date(booking.startDate);
      const end = new Date(booking.endDate);
      const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      const totalPrice = nights * property.price;
      
      await api.post('/bookings', {
        propertyId: property.id,
        startDate: booking.startDate,
        endDate: booking.endDate,
        totalPrice,
        guestCount: booking.guestCount,
        guestName: booking.guestName,
        guestPhone: booking.guestPhone
      });
      
      alert('Booking confirmed! Check your bookings page.');
      navigate('/bookings');
    } catch (error) {
      alert(error.response?.data?.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <LoadingState />;
  if (!property) return <div className="container">Property not found</div>;

  return (
    <div className="property-details">
      <div className="container">
        {/* Image Gallery */}
        <div className="gallery">
          <div className="main-image">
            <img src={property.images?.[selectedImage] || '/placeholder.jpg'} alt={property.title} />
          </div>
          <div className="thumbnails">
            {(property.images || []).map((img, idx) => (
              <img
                key={idx}
                src={img}
                alt={`Thumbnail ${idx + 1}`}
                className={idx === selectedImage ? 'active' : ''}
                onClick={() => setSelectedImage(idx)}
              />
            ))}
          </div>
        </div>

        <div className="details-grid">
          {/* Left Column - Property Info */}
          <div className="property-info">
            <h1>{property.title}</h1>
            <p className="address">📍 {property.address}, {property.city}</p>
            <div className="specs">
              <span>🛏️ {property.bedrooms} bedrooms</span>
              <span>🛁 {property.bathrooms} bathrooms</span>
              <span>📐 {property.area_sqm} m²</span>
            </div>
            <p className="price">${property.price}/night</p>
            <p className="description">{property.description}</p>
            
            {/* Map View - DB-02: Geo-spatial */}
            {property.latitude && property.longitude && (
              <div className="map-section">
                <h3>Location</h3>
                <MapView 
                  lat={property.latitude} 
                  lng={property.longitude} 
                  zoom={15}
                />
              </div>
            )}
          </div>

          {/* Right Column - Booking Form */}
          <div className="booking-form">
            <h3>Book This Property</h3>
            <form onSubmit={handleBooking}>
              <div className="form-group">
                <label>Check-in Date</label>
                <input
                  type="date"
                  value={booking.startDate}
                  onChange={(e) => setBooking({...booking, startDate: e.target.value})}
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="form-group">
                <label>Check-out Date</label>
                <input
                  type="date"
                  value={booking.endDate}
                  onChange={(e) => setBooking({...booking, endDate: e.target.value})}
                  required
                  min={booking.startDate || new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="form-group">
                <label>Number of Guests</label>
                <input
                  type="number"
                  value={booking.guestCount}
                  onChange={(e) => setBooking({...booking, guestCount: e.target.value})}
                  min={1}
                  max={property.maxGuests || 10}
                  required
                />
              </div>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={booking.guestName}
                  onChange={(e) => setBooking({...booking, guestName: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={booking.guestPhone}
                  onChange={(e) => setBooking({...booking, guestPhone: e.target.value})}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={bookingLoading}>
                {bookingLoading ? 'Processing...' : 'Book Now'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PropertyDetails;