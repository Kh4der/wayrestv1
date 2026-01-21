-- Enable earthdistance extension for location queries
CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;

CREATE TABLE chargers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    charger_type VARCHAR(50) NOT NULL,
    connector_type VARCHAR(50) NOT NULL,
    power_kw DECIMAL(6,2) NOT NULL,
    price_per_unit DECIMAL(10,2),
    price_unit VARCHAR(20) DEFAULT 'kWh',
    is_free BOOLEAN DEFAULT FALSE,
    availability_hours VARCHAR(100),
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    images TEXT[],
    amenities TEXT[],
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_chargers_owner ON chargers(owner_id);
CREATE INDEX idx_chargers_city ON chargers(city);
CREATE INDEX idx_chargers_status ON chargers(status);
CREATE INDEX idx_chargers_type ON chargers(charger_type);
CREATE INDEX idx_chargers_location ON chargers USING GIST (
    ll_to_earth(latitude, longitude)
);
