-- ============================================
-- Migration: 002_properties.sql
-- Description: Create properties table with PostGIS for geo-spatial queries
-- ASR: DB-02 (Geo-spatial queries), DB-04 (Scalability)
-- ============================================

-- Enable PostGIS extension for geo-spatial support
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- Properties table
CREATE TABLE IF NOT EXISTS properties (
    id SERIAL PRIMARY KEY,
    landlord_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    sub_city VARCHAR(100),
    woreda VARCHAR(50),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    location GEOGRAPHY(POINT, 4326),  -- DB-02: Geo-spatial point
    bedrooms INTEGER DEFAULT 1,
    bathrooms DECIMAL(3, 1) DEFAULT 1,
    area_sqm INTEGER,
    property_type VARCHAR(50),
    amenities TEXT[] DEFAULT '{}',
    images TEXT[] DEFAULT '{}',
    is_available BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    view_count INTEGER DEFAULT 0,
    rating DECIMAL(3, 2) DEFAULT 0,
    total_reviews INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT valid_property_type CHECK (property_type IN ('apartment', 'house', 'condo', 'villa', 'studio', 'commercial')),
    CONSTRAINT valid_price CHECK (price > 0),
    CONSTRAINT valid_bedrooms CHECK (bedrooms >= 0),
    CONSTRAINT valid_bathrooms CHECK (bathrooms >= 0)
);

-- DB-02: Geo-spatial index for radius searches
CREATE INDEX IF NOT EXISTS idx_properties_location ON properties USING GIST (location);

-- Indexes for performance (DB-04)
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_properties_bedrooms ON properties(bedrooms);
CREATE INDEX IF NOT EXISTS idx_properties_landlord ON properties(landlord_id);
CREATE INDEX IF NOT EXISTS idx_properties_created ON properties(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_properties_available ON properties(is_available);
CREATE INDEX IF NOT EXISTS idx_properties_featured ON properties(is_featured);
CREATE INDEX IF NOT EXISTS idx_properties_rating ON properties(rating DESC);

-- Partial index for available properties only
CREATE INDEX IF NOT EXISTS idx_properties_available_geo ON properties USING GIST (location) WHERE is_available = true;

-- Full-text search index (for keyword search)
ALTER TABLE properties ADD COLUMN IF NOT EXISTS search_vector TSVECTOR 
    GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(city, '')), 'C')
    ) STORED;

CREATE INDEX IF NOT EXISTS idx_properties_search ON properties USING GIN (search_vector);

-- Add trigger for updated_at
CREATE TRIGGER update_properties_updated_at 
    BEFORE UPDATE ON properties 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE properties IS 'Property listings with geo-spatial support for location-based search';
COMMENT ON COLUMN properties.location IS 'PostGIS geography point for spatial queries (DB-02)';
COMMENT ON COLUMN properties.search_vector IS 'Full-text search vector for keyword search';