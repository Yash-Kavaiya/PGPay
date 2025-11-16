-- PGPay Booking System - Detailed Database Schema

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users/Customers Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(20),
    profile_image_url TEXT,
    kyc_verified BOOLEAN DEFAULT FALSE,
    kyc_document_type VARCHAR(50),
    kyc_document_number VARCHAR(100),
    kyc_document_url TEXT,
    emergency_contact_name VARCHAR(200),
    emergency_contact_phone VARCHAR(20),
    address_line1 TEXT,
    address_line2 TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Properties/PG Table
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    property_type VARCHAR(50), -- 'PG', 'Hostel', 'Flat', 'Room'
    address_line1 TEXT NOT NULL,
    address_line2 TEXT,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(10) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    total_rooms INTEGER NOT NULL,
    amenities JSONB, -- {wifi: true, ac: true, parking: true, etc}
    rules JSONB, -- {smoking: false, pets: false, visitors_allowed: true, etc}
    images JSONB, -- Array of image URLs
    owner_id UUID REFERENCES users(id),
    rating DECIMAL(3, 2) DEFAULT 0.00,
    total_reviews INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Rooms Table
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    room_number VARCHAR(50) NOT NULL,
    room_type VARCHAR(50), -- 'Single', 'Double', 'Triple', 'Shared'
    floor_number INTEGER,
    max_occupancy INTEGER NOT NULL,
    base_price DECIMAL(10, 2) NOT NULL,
    area_sqft INTEGER,
    amenities JSONB,
    images JSONB,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(property_id, room_number)
);

-- Pricing Rules Table
CREATE TABLE pricing_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(50), -- 'seasonal', 'duration', 'weekend', 'special'
    start_date DATE,
    end_date DATE,
    discount_percentage DECIMAL(5, 2),
    price_multiplier DECIMAL(5, 2),
    min_duration_days INTEGER,
    max_duration_days INTEGER,
    days_of_week JSONB, -- [1, 2, 3, 4, 5, 6, 7] for Mon-Sun
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bookings Table (Main)
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_reference VARCHAR(20) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id),
    property_id UUID REFERENCES properties(id),
    room_id UUID REFERENCES rooms(id),

    -- Booking Details
    check_in_date DATE NOT NULL,
    check_in_time TIME,
    check_out_date DATE NOT NULL,
    check_out_time TIME,
    actual_check_in_timestamp TIMESTAMP,
    actual_check_out_timestamp TIMESTAMP,

    -- Guest Information
    number_of_guests INTEGER NOT NULL,
    guest_details JSONB, -- Array of guest info for group bookings
    primary_guest_name VARCHAR(255),
    primary_guest_phone VARCHAR(20),
    primary_guest_email VARCHAR(255),

    -- Additional Details
    special_requests TEXT,
    purpose_of_stay VARCHAR(100), -- 'Business', 'Leisure', 'Education', etc
    vehicle_details JSONB, -- {type, number, model}

    -- Pricing
    base_amount DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) DEFAULT 0,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    service_charge DECIMAL(10, 2) DEFAULT 0,
    security_deposit DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,

    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    -- 'pending', 'confirmed', 'checked_in', 'checked_out', 'completed', 'cancelled', 'no_show'
    booking_source VARCHAR(50), -- 'web', 'mobile', 'phone', 'walk_in'

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    cancelled_at TIMESTAMP,
    cancellation_reason TEXT,

    -- Flags
    is_group_booking BOOLEAN DEFAULT FALSE,
    requires_invoice BOOLEAN DEFAULT TRUE,
    terms_accepted BOOLEAN DEFAULT FALSE,

    -- Metadata
    metadata JSONB -- For additional flexible data
);

-- Booking History/Audit Trail
CREATE TABLE booking_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES users(id),
    previous_status VARCHAR(50),
    new_status VARCHAR(50),
    change_type VARCHAR(50), -- 'status_change', 'modification', 'cancellation'
    change_details JSONB,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payments Table
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES bookings(id),
    payment_reference VARCHAR(100) UNIQUE NOT NULL,

    -- Payment Details
    amount DECIMAL(10, 2) NOT NULL,
    payment_type VARCHAR(50), -- 'booking', 'deposit', 'penalty', 'refund'
    payment_method VARCHAR(50), -- 'upi', 'card', 'netbanking', 'wallet', 'cash'
    payment_gateway VARCHAR(50), -- 'razorpay', 'stripe', 'payu'

    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'initiated',
    -- 'initiated', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded'

    -- Gateway Details
    gateway_transaction_id VARCHAR(255),
    gateway_response JSONB,

    -- Timestamps
    initiated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    failed_at TIMESTAMP,
    failure_reason TEXT,

    -- Refund Details
    refund_amount DECIMAL(10, 2) DEFAULT 0,
    refund_initiated_at TIMESTAMP,
    refund_completed_at TIMESTAMP,
    refund_reference VARCHAR(100),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reviews and Ratings
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES bookings(id),
    user_id UUID REFERENCES users(id),
    property_id UUID REFERENCES properties(id),
    room_id UUID REFERENCES rooms(id),

    overall_rating INTEGER CHECK (overall_rating >= 1 AND overall_rating <= 5),
    cleanliness_rating INTEGER CHECK (cleanliness_rating >= 1 AND cleanliness_rating <= 5),
    staff_rating INTEGER CHECK (staff_rating >= 1 AND staff_rating <= 5),
    amenities_rating INTEGER CHECK (amenities_rating >= 1 AND amenities_rating <= 5),
    value_for_money_rating INTEGER CHECK (value_for_money_rating >= 1 AND value_for_money_rating <= 5),

    review_title VARCHAR(255),
    review_text TEXT,
    images JSONB, -- Array of image URLs

    is_verified BOOLEAN DEFAULT FALSE,
    is_published BOOLEAN DEFAULT TRUE,
    helpful_count INTEGER DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    booking_id UUID REFERENCES bookings(id),

    notification_type VARCHAR(50), -- 'email', 'sms', 'push', 'whatsapp'
    notification_category VARCHAR(50), -- 'booking_confirmation', 'reminder', 'payment', 'cancellation'

    recipient VARCHAR(255) NOT NULL,
    subject VARCHAR(500),
    message TEXT NOT NULL,

    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'delivered', 'read'

    sent_at TIMESTAMP,
    delivered_at TIMESTAMP,
    read_at TIMESTAMP,
    failed_at TIMESTAMP,
    failure_reason TEXT,

    provider_response JSONB,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Discount Codes/Coupons
CREATE TABLE discount_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,

    discount_type VARCHAR(20), -- 'percentage', 'fixed'
    discount_value DECIMAL(10, 2) NOT NULL,
    max_discount_amount DECIMAL(10, 2),

    min_booking_amount DECIMAL(10, 2),
    max_usage_count INTEGER,
    current_usage_count INTEGER DEFAULT 0,
    max_usage_per_user INTEGER DEFAULT 1,

    valid_from TIMESTAMP NOT NULL,
    valid_until TIMESTAMP NOT NULL,

    applicable_properties JSONB, -- Array of property IDs
    applicable_room_types JSONB,

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Booking Discount Usage
CREATE TABLE booking_discounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES bookings(id),
    discount_code_id UUID REFERENCES discount_codes(id),
    user_id UUID REFERENCES users(id),
    discount_amount DECIMAL(10, 2) NOT NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Availability Calendar
CREATE TABLE availability_calendar (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    reason VARCHAR(255), -- 'booked', 'maintenance', 'blocked'
    booking_id UUID REFERENCES bookings(id),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(room_id, date)
);

-- Indexes for Performance
CREATE INDEX idx_bookings_user_id ON bookings(user_id);
CREATE INDEX idx_bookings_property_id ON bookings(property_id);
CREATE INDEX idx_bookings_room_id ON bookings(room_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_check_in_date ON bookings(check_in_date);
CREATE INDEX idx_bookings_check_out_date ON bookings(check_out_date);
CREATE INDEX idx_bookings_reference ON bookings(booking_reference);
CREATE INDEX idx_payments_booking_id ON payments(booking_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_availability_room_date ON availability_calendar(room_id, date);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
