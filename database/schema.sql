-- =============================================================================
-- VoltGo: On-Demand Home Electrical Services
-- MySQL 8.0+ Database Schema
-- =============================================================================

CREATE DATABASE IF NOT EXISTS voltgo_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE voltgo_db;

-- -----------------------------------------------------------------------------
-- 1. users: Stores both customers and electrician user accounts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'electrician') NOT NULL DEFAULT 'customer',
  avatar_url VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. electricians: Real-time profile, availability, rating & GPS for partners
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS electricians (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  specialization VARCHAR(160) NOT NULL DEFAULT 'General Home Electrical',
  experience_years TINYINT UNSIGNED NOT NULL DEFAULT 3,
  license_number VARCHAR(64) NULL,
  rating DECIMAL(2, 1) NOT NULL DEFAULT 4.8,
  total_jobs INT UNSIGNED NOT NULL DEFAULT 0,
  is_online TINYINT(1) NOT NULL DEFAULT 0,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  current_lat DECIMAL(10, 7) NULL,
  current_lng DECIMAL(10, 7) NULL,
  last_location_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_electricians_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX idx_electricians_online_available (is_online, is_available),
  INDEX idx_electricians_coords (current_lat, current_lng),
  INDEX idx_electricians_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. services: Catalog of categorized electrical services & base pricing
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(60) NOT NULL,
  description VARCHAR(255) NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'zap',
  base_price DECIMAL(10, 2) NOT NULL,
  estimated_duration_min SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_services_category (category),
  INDEX idx_services_active_order (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. bookings: Core booking lifecycle, OTP verification & route coordinates
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(24) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  electrician_id INT UNSIGNED NULL,
  status ENUM(
    'pending',
    'accepted',
    'en_route',
    'arrived',
    'in_progress',
    'completed',
    'cancelled'
  ) NOT NULL DEFAULT 'pending',
  pickup_address VARCHAR(350) NOT NULL,
  customer_lat DECIMAL(10, 7) NOT NULL,
  customer_lng DECIMAL(10, 7) NOT NULL,
  electrician_start_lat DECIMAL(10, 7) NULL,
  electrician_start_lng DECIMAL(10, 7) NULL,
  estimated_total DECIMAL(10, 2) NOT NULL,
  final_total DECIMAL(10, 2) NULL,
  estimated_eta_min SMALLINT UNSIGNED NULL,
  distance_km DECIMAL(6, 2) NULL,
  start_otp CHAR(4) NOT NULL,
  otp_verified TINYINT(1) NOT NULL DEFAULT 0,
  notes VARCHAR(500) NULL,
  accepted_at TIMESTAMP NULL,
  arrived_at TIMESTAMP NULL,
  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  cancelled_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_customer
    FOREIGN KEY (customer_id) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_bookings_electrician
    FOREIGN KEY (electrician_id) REFERENCES electricians(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  INDEX idx_bookings_customer_created (customer_id, created_at),
  INDEX idx_bookings_electrician_status (electrician_id, status),
  INDEX idx_bookings_status_created (status, created_at),
  INDEX idx_bookings_customer_coords (customer_lat, customer_lng)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. booking_items: Line items linking each booking to selected services
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS booking_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  quantity SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL,
  line_total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_items_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_booking_items_service
    FOREIGN KEY (service_id) REFERENCES services(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  UNIQUE KEY uq_booking_service (booking_id, service_id),
  INDEX idx_booking_items_booking (booking_id),
  INDEX idx_booking_items_service (service_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
