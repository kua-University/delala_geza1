import React, { useState } from 'react';
import { useGeolocation } from '../hooks/useGeolocation';
import './SearchBar.css';

function SearchBar({ onSearch, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery);
  const [location, setLocation] = useState('');
  const [useMyLocation, setUseMyLocation] = useState(false);
  const { getCurrentPosition, loading: locationLoading } = useGeolocation();

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (location) params.append('city', location);
    onSearch(params);
  };

  const handleUseMyLocation = async () => {
    setUseMyLocation(true);
    const pos = await getCurrentPosition();
    if (pos) {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      params.append('lat', pos.latitude);
      params.append('lng', pos.longitude);
      params.append('radius', 5);
      onSearch(params);
    }
    setUseMyLocation(false);
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Search by city, property type, or keyword..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="search-input"
      />
      <input
        type="text"
        placeholder="Location (city)"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        className="location-input"
      />
      <button type="button" onClick={handleUseMyLocation} className="location-btn">
        {locationLoading ? '📍...' : '📍 Near Me'}
      </button>
      <button type="submit" className="search-btn">🔍 Search</button>
    </form>
  );
}

export default SearchBar;