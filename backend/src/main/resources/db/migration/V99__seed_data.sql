-- Seed test users
INSERT INTO users (id, keycloak_id, name, email, phone, role, created_at, updated_at) VALUES
    ('11111111-1111-1111-1111-111111111111', 'kc-user-1', 'Test Driver', 'driver@test.com', '9876543210', 'EV_DRIVER', NOW(), NOW()),
    ('22222222-2222-2222-2222-222222222222', 'kc-user-2', 'Test Charger Owner', 'charger@test.com', '9876543211', 'CHARGER_OWNER', NOW(), NOW()),
    ('33333333-3333-3333-3333-333333333333', 'kc-user-3', 'Test Space Owner', 'space@test.com', '9876543212', 'SPACE_OWNER', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Seed test chargers
INSERT INTO chargers (id, owner_id, title, description, charger_type, connector_type, power_kw,
    price_per_unit, price_unit, is_free, latitude, longitude, address, city, state, pincode, status, created_at, updated_at) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222',
     'Home Charger - Koramangala', 'Fast charging at home', 'HOME', 'TYPE_2', 7.4,
     10.00, 'kWh', false, 12.9352, 77.6245, 'Koramangala 4th Block', 'Bangalore', 'Karnataka', '560034', 'ACTIVE', NOW(), NOW()),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222',
     'Free Charger - Indiranagar', 'Free slow charging', 'HOME', 'WALL_SOCKET', 3.3,
     0, 'kWh', true, 12.9784, 77.6408, 'Indiranagar 100ft Road', 'Bangalore', 'Karnataka', '560038', 'ACTIVE', NOW(), NOW()),
    ('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222',
     'DC Fast Charger - Whitefield', 'Ultra fast DC charging', 'COMMERCIAL', 'CCS2', 50.0,
     18.00, 'kWh', false, 12.9698, 77.7500, 'Whitefield Main Road', 'Bangalore', 'Karnataka', '560066', 'ACTIVE', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Seed test spaces
INSERT INTO spaces (id, owner_id, title, description, space_type, listing_type, area_sqft, price,
    price_unit, latitude, longitude, address, city, state, pincode, has_power_connection, status, created_at, updated_at) VALUES
    ('dddddddd-dddd-dddd-dddd-dddddddddddd', '33333333-3333-3333-3333-333333333333',
     'Commercial Plot - MG Road', 'Prime location on MG Road', 'COMMERCIAL_PLOT', 'RENT', 500,
     25000.00, 'per_month', 12.9716, 77.5946, 'MG Road', 'Bangalore', 'Karnataka', '560001', true, 'ACTIVE', NOW(), NOW()),
    ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '33333333-3333-3333-3333-333333333333',
     'Parking Space - Koramangala', 'Parking with 3-phase power', 'APARTMENT_PARKING', 'PARTNERSHIP', 200,
     0, 'revenue_share', 12.9352, 77.6245, 'Koramangala 5th Block', 'Bangalore', 'Karnataka', '560034', true, 'ACTIVE', NOW(), NOW())
ON CONFLICT DO NOTHING;
