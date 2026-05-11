import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import LoadingState from '../components/LoadingState';
import api from '../services/api';
import './Home.css';

function Home() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [featuredProperties, setFeaturedProperties] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProperties();
    fetchFeaturedProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      const response = await api.get('/properties?limit=6');
      setProperties(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch properties:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeaturedProperties = async () => {
    try {
      const response = await api.get('/properties?limit=3&featured=true');
      setFeaturedProperties(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch featured:', error);
    }
  };

  const handleSearch = (searchParams) => {
    const params = new URLSearchParams(searchParams).toString();
    navigate(`/search?${params}`);
  };

  if (loading) return <LoadingState />;

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <h1>Find Your Perfect Home</h1>
          <p>Discover the best rental properties across Ethiopia</p>
          <SearchBar onSearch={handleSearch} />
        </div>
      </section>

      {/* Featured Properties */}
      {featuredProperties.length > 0 && (
        <section className="featured">
          <div className="container">
            <h2>Featured Properties</h2>
            <div className="featured-grid">
              {featuredProperties.map(property => (
                <PropertyCard key={property.id} property={property} featured />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recent Properties */}
      <section className="recent">
        <div className="container">
          <h2>Recently Added</h2>
          <div className="properties-grid">
            {properties.map(property => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;