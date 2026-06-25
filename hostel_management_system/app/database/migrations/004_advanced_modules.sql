-- Advanced Modules Schema Expansion
-- Leave Requests
CREATE TABLE IF NOT EXISTS leave_requests (
    request_id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    actioned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actioned_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Inventory
CREATE TABLE IF NOT EXISTS inventory_assets (
    asset_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    total_quantity INTEGER NOT NULL DEFAULT 0,
    maintenance_quantity INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Visitors
CREATE TABLE IF NOT EXISTS visitor_logs (
    visitor_id SERIAL PRIMARY KEY,
    visitor_name VARCHAR(100) NOT NULL,
    student_id INTEGER REFERENCES students(student_id) ON DELETE SET NULL, -- Who they are visiting
    purpose VARCHAR(255) NOT NULL,
    check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    check_out_time TIMESTAMP
);

-- Mess Menu
CREATE TABLE IF NOT EXISTS mess_menu (
    menu_id SERIAL PRIMARY KEY,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('Breakfast', 'Lunch', 'Dinner')),
    items TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(day_of_week, meal_type)
);

-- Seed basic inventory so it doesn't look empty
INSERT INTO inventory_assets (name, category, total_quantity, maintenance_quantity) VALUES
('Wooden Bed Frame', 'Furniture', 1200, 15),
('Mattress', 'Furniture', 1200, 5),
('Study Table', 'Furniture', 1200, 22),
('Ceiling Fan', 'Electrical', 400, 8),
('Water Cooler', 'Electrical', 20, 2)
ON CONFLICT DO NOTHING;

-- Seed default mess menu
INSERT INTO mess_menu (day_of_week, meal_type, items) VALUES
('Monday', 'Breakfast', 'Poha, Jalebi, Tea, Coffee'),
('Monday', 'Lunch', 'Roti, Dal Tadka, Aloo Gobi, Rice, Salad'),
('Monday', 'Dinner', 'Puri, Chole, Pulao, Gulab Jamun'),
('Tuesday', 'Breakfast', 'Idli, Sambar, Coconut Chutney'),
('Tuesday', 'Lunch', 'Roti, Rajma, Jeera Rice, Curd'),
('Tuesday', 'Dinner', 'Veg Biryani, Raita, Papad')
ON CONFLICT DO NOTHING;
