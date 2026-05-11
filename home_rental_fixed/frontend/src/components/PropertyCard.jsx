import React from 'react';
import { useNavigate } from 'react-router-dom';
import './PropertyCard.css';

function PropertyCard({ property, featured = false }) {
  const navigate = useNavigate();

  return (
    <div 
      className={`property-card ${featured ? 'featured' : ''}`}
      onClick={() => navigate(`/property/${property.id}`)}
    >
      <div className="card-image">
        <img src={property.images?.[0] || '/placeholder.jpg'} alt={property.title} />
        {featured && <span className="featured-badge">Featured</span>}
      </div>
      <div className="card-content">
        <h3>{property.title}</h3>
        <p className="location">📍 {property.city}</p>
        <div className="details">
          <span>🛏️ {property.bedrooms}</span>
          <span>🛁 {property.bathrooms}</span>
          <span>📐 {property.area_sqm}m²</span>
        </div>
        <p className="price">${property.price}<span>/night</span></p>
      </div>
    </div>
  );
}

export default PropertyCard;