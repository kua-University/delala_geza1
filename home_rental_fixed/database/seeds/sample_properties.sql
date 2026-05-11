-- ============================================
-- Seed: sample_properties.sql
-- Description: Sample property data for development
-- ============================================

-- Insert sample users
INSERT INTO users (email, password_hash, full_name, phone, role) VALUES
('landlord1@example.com', '$2b$10$dummyhash', 'John Smith', '+251911111111', 'landlord'),
('landlord2@example.com', '$2b$10$dummyhash', 'Sarah Johnson', '+251922222222', 'landlord'),
('tenant1@example.com', '$2b$10$dummyhash', 'Mike Tenant', '+251933333333', 'tenant')
ON CONFLICT (email) DO NOTHING;

-- Insert sample properties with PostGIS geo-spatial data
-- Addis Ababa properties
INSERT INTO properties (landlord_id, title, description, price, address, city, sub_city, latitude, longitude, location, bedrooms, bathrooms, area_sqm, property_type, amenities, images, is_featured) VALUES
(
    (SELECT id FROM users WHERE email = 'landlord1@example.com'),
    'Modern Apartment in Bole',
    'Beautiful 2-bedroom apartment in the heart of Bole, close to restaurants and shopping centers. Fully furnished with modern appliances.',
    2500,
    'Bole Road, Near Friendship Mall',
    'Addis Ababa',
    'Bole',
    9.0054, 38.7636,
    ST_SetSRID(ST_MakePoint(38.7636, 9.0054), 4326),
    2, 2, 120, 'apartment',
    ARRAY['wifi', 'parking', 'gym', 'security', 'elevator'],
    ARRAY['/images/property1.jpg', '/images/property1a.jpg'],
    true
),
(
    (SELECT id FROM users WHERE email = 'landlord1@example.com'),
    'Cozy Studio in Kazanchis',
    'Perfect for singles or couples. Fully furnished studio with kitchenette and private bathroom.',
    1500,
    'Kazanchis Business District',
    'Addis Ababa',
    'Kazanchis',
    9.0192, 38.7587,
    ST_SetSRID(ST_MakePoint(38.7587, 9.0192), 4326),
    1, 1, 65, 'studio',
    ARRAY['wifi', 'security', 'water_heater'],
    ARRAY['/images/property2.jpg'],
    false
),
(
    (SELECT id FROM users WHERE email = 'landlord2@example.com'),
    'Luxury Villa in Old Airport',
    'Spacious 4-bedroom villa with garden, parking, and 24/7 security. Ideal for families or expats.',
    8000,
    'Old Airport Area',
    'Addis Ababa',
    'Bole',
    8.9836, 38.7906,
    ST_SetSRID(ST_MakePoint(38.7906, 8.9836), 4326),
    4, 3.5, 350, 'villa',
    ARRAY['wifi', 'parking', 'garden', 'security', 'backup_power', 'maid_room'],
    ARRAY['/images/property3.jpg', '/images/property3a.jpg', '/images/property3b.jpg'],
    true
),
(
    (SELECT id FROM users WHERE email = 'landlord2@example.com'),
    'Family Home in CMC',
    'Well-maintained family home with 3 bedrooms, large living area, and backyard.',
    4500,
    'CMC Area',
    'Addis Ababa',
    'Yeka',
    9.0606, 38.8700,
    ST_SetSRID(ST_MakePoint(38.8700, 9.0606), 4326),
    3, 2, 200, 'house',
    ARRAY['wifi', 'parking', 'garden', 'security'],
    ARRAY['/images/property4.jpg'],
    false
);

-- Bahir Dar properties
INSERT INTO properties (landlord_id, title, description, price, address, city, latitude, longitude, location, bedrooms, bathrooms, area_sqm, property_type, amenities, images) VALUES
(
    (SELECT id FROM users WHERE email = 'landlord1@example.com'),
    'Lake View Apartment',
    'Beautiful apartment with stunning views of Lake Tana. Walking distance to city center.',
    1800,
    'Lake Tana Shore',
    'Bahir Dar',
    11.5742, 37.3613,
    ST_SetSRID(ST_MakePoint(37.3613, 11.5742), 4326),
    2, 1.5, 110, 'apartment',
    ARRAY['wifi', 'lake_view', 'parking', 'security'],
    ARRAY['/images/property5.jpg']
);

-- Additional properties for variety
INSERT INTO properties (landlord_id, title, description, price, address, city, latitude, longitude, location, bedrooms, bathrooms, area_sqm, property_type, amenities, images) VALUES
(
    (SELECT id FROM users WHERE email = 'landlord2@example.com'),
    'Budget Studio in Mexico',
    'Affordable studio perfect for students or young professionals. Near public transport.',
    1000,
    'Mexico Area',
    'Addis Ababa',
    9.0322, 38.7483,
    ST_SetSRID(ST_MakePoint(38.7483, 9.0322), 4326),
    1, 1, 50, 'studio',
    ARRAY['wifi', 'security'],
    ARRAY['/images/property6.jpg']
),
(
    (SELECT id FROM users WHERE email = 'landlord1@example.com'),
    'Executive Condo in Summit',
    'Luxury condo with premium finishes and breathtaking city views.',
    5500,
    'Summit Area',
    'Addis Ababa',
    9.0824, 38.7914,
    ST_SetSRID(ST_MakePoint(38.7914, 9.0824), 4326),
    3, 2.5, 180, 'condo',
    ARRAY['wifi', 'parking', 'gym', 'security', 'pool', 'backup_power'],
    ARRAY['/images/property7.jpg'],
    true
);

-- Update property counts
DO $$
DECLARE
    prop RECORD;
BEGIN
    FOR prop IN SELECT id, landlord_id FROM properties LOOP
        UPDATE properties SET view_count = floor(random() * 500 + 1) WHERE id = prop.id;
    END LOOP;
END $$;

-- Create materialized view for property statistics (performance optimization)
CREATE MATERIALIZED VIEW IF NOT EXISTS property_stats AS
SELECT 
    p.id,
    p.title,
    p.city,
    p.price,
    p.rating,
    COUNT(b.id) as total_bookings,
    COUNT(CASE WHEN b.status = 'confirmed' THEN 1 END) as active_bookings
FROM properties p
LEFT JOIN bookings b ON p.id = b.property_id
GROUP BY p.id;

-- Refresh materialized view
REFRESH MATERIALIZED VIEW property_stats;

-- Comments
COMMENT ON MATERIALIZED VIEW property_stats IS 'Aggregated property statistics for dashboard';