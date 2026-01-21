CREATE TABLE spaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    space_type VARCHAR(50) NOT NULL,
    listing_type VARCHAR(20) NOT NULL,
    area_sqft INTEGER,
    price DECIMAL(12,2),
    price_unit VARCHAR(20),
    partnership_terms TEXT,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    images TEXT[],
    amenities TEXT[],
    has_power_connection BOOLEAN DEFAULT FALSE,
    power_capacity_kw INTEGER,
    has_water BOOLEAN DEFAULT FALSE,
    has_parking BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_spaces_owner ON spaces(owner_id);
CREATE INDEX idx_spaces_city ON spaces(city);
CREATE INDEX idx_spaces_status ON spaces(status);
CREATE INDEX idx_spaces_listing_type ON spaces(listing_type);
CREATE INDEX idx_spaces_location ON spaces USING GIST (
    ll_to_earth(latitude, longitude)
);
