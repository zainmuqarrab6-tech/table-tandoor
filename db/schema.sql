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

-- 2. Menu Items
CREATE TABLE IF NOT EXISTS menu_items (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'Mains',
  description VARCHAR(255) NOT NULL DEFAULT '',
  price INT NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Orders (Table -> Reception -> Kitchen -> Ready)
CREATE TABLE IF NOT EXISTS orders (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  table_id VARCHAR(20) NOT NULL,
  status ENUM('placed', 'kitchen', 'ready') NOT NULL DEFAULT 'placed',
  paid TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_status_paid (status, paid),
  INDEX idx_orders_table_paid (table_id, paid)
);

-- 4. Order Line Items (each dish inside an order)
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

-- 5. Waiter Calls from tables
CREATE TABLE IF NOT EXISTS waiter_calls (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  table_id VARCHAR(20) NOT NULL,
  resolved TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_waiter_calls_active (resolved, table_id)
);

-- Seed starter tables
INSERT IGNORE INTO restaurant_tables (id, label) VALUES
  ('1', 'Table 1'),
  ('2', 'Table 2'),
  ('3', 'Table 3');

-- Seed starter menu
INSERT IGNORE INTO menu_items (id, name, category, description, price) VALUES
  ('m1', 'Chicken Biryani', 'Mains', 'Fragrant basmati rice with spiced chicken.', 450),
  ('m2', 'Beef Burger', 'Mains', 'Grilled beef patty, cheese, lettuce and tomato.', 550),
  ('m3', 'Margherita Pizza', 'Mains', 'Tomato, mozzarella and fresh basil.', 900),
  ('m4', 'Chicken Karahi', 'Mains', 'Chicken cooked in tomato, ginger and chillies.', 1200),
  ('m5', 'French Fries', 'Sides', 'Crispy golden fries, lightly salted.', 250),
  ('m6', 'Garlic Naan', 'Sides', 'Soft naan with garlic and herbs.', 80),
  ('m7', 'Soft Drink', 'Drinks', 'Chilled and served with ice.', 120),
  ('m8', 'Chai', 'Drinks', 'Hot milk tea, freshly brewed.', 100);
