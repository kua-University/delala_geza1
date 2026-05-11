import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import LoadingState from '../components/LoadingState';
import api from '../services/api';
import './SearchResults.css';

function SearchResults() {
  const location = useLocation();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    bedrooms: ''
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    performSearch(params);
  }, [location.search]);

  const performSearch = async (params) => {
    setLoading(true);
    try {
      const response = await api.get(`/search?${params.toString()}`);
      setProperties(response.data.data?.results || []);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    const params = new URLSearchParams(location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    
    performSearch(params);
  };

  if (loading) return <LoadingState />;

  return (
    <div className="search-results">
      <div className="container">
        <div className="results-header">
          <h1>Search Results</h1>
          <p>{properties.length} properties found</p>
        </div>

        <div className="results-layout">
          {/* Filters Sidebar */}
          <aside className="filters-sidebar">
            <h3>Filters</h3>
            <div className="filter-group">
              <label>Min Price</label>
              <input
                type="number"
                placeholder="Min"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label>Max Price</label>
              <input
                type="number"
                placeholder="Max"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label>Bedrooms</label>
              <select value={filters.bedrooms} onChange={(e) => handleFilterChange('bedrooms', e.target.value)}>
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
              </select>
            </div>
          </aside>

          {/* Results Grid */}
          <div className="results-grid">
            {properties.length === 0 ? (
              <div className="no-results">
                <p>No properties found matching your criteria.</p>
                <p>Try adjusting your filters or search term.</p>
              </div>
            ) : (
              properties.map(property => (
                <PropertyCard key={property.id} property={property} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SearchResults;