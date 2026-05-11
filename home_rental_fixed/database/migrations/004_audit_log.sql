-- ============================================
-- Migration: 004_audit_log.sql
-- Description: Create audit log tables
-- ASR: DB-06 (Audit logging for dispute resolution)
-- ============================================

-- Property audit log (DB-06: Track price changes)
CREATE TABLE IF NOT EXISTS property_audit_log (
    id BIGSERIAL PRIMARY KEY,
    property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    changed_by INTEGER REFERENCES users(id),
    field_name VARCHAR(100) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    changed_at TIMESTAMP DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT,
    
    INDEX idx_property_audit_property (property_id),
    INDEX idx_property_audit_changed_by (changed_by),
    INDEX idx_property_audit_changed_at (changed_at)
);

-- Booking audit log
CREATE TABLE IF NOT EXISTS booking_audit_log (
    id BIGSERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    changed_by INTEGER REFERENCES users(id),
    action VARCHAR(50) NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    reason TEXT,
    changed_at TIMESTAMP DEFAULT NOW(),
    ip_address INET,
    
    INDEX idx_booking_audit_booking (booking_id),
    INDEX idx_booking_audit_changed_at (changed_at)
);

-- User activity log (login attempts, profile changes)
CREATE TABLE IF NOT EXISTS user_activity_log (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    
    INDEX idx_user_activity_user (user_id),
    INDEX idx_user_activity_action (action),
    INDEX idx_user_activity_created (created_at)
);

-- Login attempts tracking (for security)
CREATE TABLE IF NOT EXISTS login_attempts (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255),
    ip_address INET,
    success BOOLEAN DEFAULT FALSE,
    attempt_time TIMESTAMP DEFAULT NOW(),
    user_agent TEXT,
    
    INDEX idx_login_attempts_email (email),
    INDEX idx_login_attempts_ip (ip_address),
    INDEX idx_login_attempts_time (attempt_time)
);

-- Create audit trigger function
CREATE OR REPLACE FUNCTION audit_property_price_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.price IS DISTINCT FROM NEW.price THEN
        INSERT INTO property_audit_log (property_id, changed_by, field_name, old_value, new_value)
        VALUES (NEW.id, current_setting('app.current_user_id', true)::INTEGER, 'price', OLD.price::TEXT, NEW.price::TEXT);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add audit trigger to properties table
CREATE TRIGGER audit_property_price
    AFTER UPDATE OF price ON properties
    FOR EACH ROW
    EXECUTE FUNCTION audit_property_price_change();

-- Comments
COMMENT ON TABLE property_audit_log IS 'Audit trail for property changes (DB-06)';
COMMENT ON TABLE booking_audit_log IS 'Audit trail for booking status changes';
COMMENT ON TABLE user_activity_log IS 'User activity tracking for security and analytics';