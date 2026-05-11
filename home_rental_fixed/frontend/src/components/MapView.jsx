import React, { useEffect, useRef } from 'react';
import './MapView.css';

// DB-02: Geo-spatial visualization
function MapView({ lat, lng, zoom = 14, markers = [] }) {
  const mapRef = useRef(null);

  useEffect(() => {
    // Load Google Maps script dynamically
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.REACT_APP_GOOGLE_MAPS_API_KEY}&libraries=places`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
      
      script.onload = initMap;
    } else {
      initMap();
    }
  }, []);

  const initMap = () => {
    if (!mapRef.current) return;
    
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: parseFloat(lat), lng: parseFloat(lng) },
      zoom: zoom,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });
    
    // Add marker for property
    new window.google.maps.Marker({
      position: { lat: parseFloat(lat), lng: parseFloat(lng) },
      map: map,
      title: 'Property Location'
    });
    
    // Add additional markers if provided
    markers.forEach(marker => {
      new window.google.maps.Marker({
        position: { lat: marker.lat, lng: marker.lng },
        map: map,
        title: marker.title
      });
    });
  };

  return <div ref={mapRef} className="map-view"></div>;
}

export default MapView;