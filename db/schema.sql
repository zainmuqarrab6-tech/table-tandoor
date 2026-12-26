-- Table Tandoor — MySQL Schema
-- Import this file into phpMyAdmin, MySQL Workbench, or via CLI:
--   mysql -u root -p < db/schema.sql

CREATE DATABASE IF NOT EXISTS table_tandoor
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE table_tandoor;

-- 1. Restaurant Tables (each QR code maps to one table id)
CREATE TABLE IF NOT EXISTS restaurant_tables (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  label VARCHAR(60) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Menu Items (managed from /admin, shown on customer QR menu)
CREATE TABLE IF NOT EXISTS menu_items (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'Mains',
  description VARCHAR(255) NOT NULL DEFAULT '',
  price INT NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Staff Users & Roles (managed from /admin)
CREATE TABLE IF NOT EXISTS staff_users (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  role ENUM('admin', 'reception', 'kitchen') NOT NULL,
  pin VARCHAR(20) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Orders (Table -> Reception -> Kitchen -> Ready, or Cancelled)
CREATE TABLE IF NOT EXISTS orders (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  table_id VARCHAR(20) NOT NULL,
  status ENUM('placed', 'kitchen', 'ready', 'cancelled') NOT NULL DEFAULT 'placed',
  note VARCHAR(255) NOT NULL DEFAULT '',
  paid TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_status_paid (status, paid),
  INDEX idx_orders_table_paid (table_id, paid)
);

-- 5. Order Line Items (each dish inside an order)
CREATE TABLE IF NOT EXISTS order_items (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_item_id VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  price INT NOT NULL,
  qty INT NOT NULL,
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE
);

-- 6. Waiter Calls from tables
CREATE TABLE IF NOT EXISTS waiter_calls (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  table_id VARCHAR(20) NOT NULL,
  resolved TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_waiter_calls_active (resolved, table_id)
);

-- Seed starter tables
INSERT IGNORE INTO restaurant_tables (id, label, is_active) VALUES
  ('1', 'Table 1', 1),
  ('2', 'Table 2', 1),
  ('3', 'Table 3', 1);

-- Seed starter menu
INSERT IGNORE INTO menu_items (id, name, category, description, price, is_available) VALUES
  ('m1', 'Chicken Biryani', 'Mains', 'Fragrant basmati rice with spiced chicken.', 450, 1),
  ('m2', 'Beef Burger', 'Mains', 'Grilled beef patty, cheese, lettuce and tomato.', 550, 1),
  ('m3', 'Margherita Pizza', 'Mains', 'Tomato, mozzarella and fresh basil.', 900, 1),
  ('m4', 'Chicken Karahi', 'Mains', 'Chicken cooked in tomato, ginger and chillies.', 1200, 1),
  ('m5', 'French Fries', 'Sides', 'Crispy golden fries, lightly salted.', 250, 1),
  ('m6', 'Garlic Naan', 'Sides', 'Soft naan with garlic and herbs.', 80, 1),
  ('m7', 'Soft Drink', 'Drinks', 'Chilled and served with ice.', 120, 1),
  ('m8', 'Chai', 'Drinks', 'Hot milk tea, freshly brewed.', 100, 1);

-- Seed starter staff (change PINs in /admin before going live!)
INSERT IGNORE INTO staff_users (id, name, role, pin, is_active) VALUES
  (1, 'Owner / Admin', 'admin', '1234', 1),
  (2, 'Reception Desk', 'reception', '1111', 1),
  (3, 'Main Kitchen', 'kitchen', '2222', 1);
