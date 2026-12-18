-- ============================================================================
-- FoodBridge Relational MySQL Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS foodbridge_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE foodbridge_db;

-- 1. Core Users Table (Authentication & Role)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  public_id VARCHAR(32) NOT NULL UNIQUE,
  role ENUM('donor', 'ngo', 'admin') NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  city VARCHAR(80) DEFAULT 'Bengaluru',
  address VARCHAR(255) NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Donor Profiles (1-to-1 with donor users)
CREATE TABLE IF NOT EXISTS donor_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  organization_name VARCHAR(160) NOT NULL,
  donor_type VARCHAR(60) NOT NULL DEFAULT 'Restaurant',
  CONSTRAINT fk_donor_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. NGO Profiles (1-to-1 with ngo users)
CREATE TABLE IF NOT EXISTS ngo_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  organization_name VARCHAR(160) NOT NULL,
  registration_no VARCHAR(80) NOT NULL,
  CONSTRAINT fk_ngo_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Food Donations
CREATE TABLE IF NOT EXISTS food_donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tracking_code VARCHAR(32) NOT NULL UNIQUE,
  donor_id INT NOT NULL,
  assigned_ngo_id INT NULL,
  food_name VARCHAR(180) NOT NULL,
  category VARCHAR(80) NOT NULL,
  quantity VARCHAR(80) NOT NULL,
  servings INT NOT NULL,
  prep_date DATE NOT NULL,
  expiry_time DATETIME NOT NULL,
  pickup_location VARCHAR(255) NOT NULL,
  description TEXT,
  food_image MEDIUMTEXT NULL,
  safe_pickup_deadline DATETIME NULL,
  instructions TEXT NULL,
  status ENUM('Pending', 'Accepted', 'Ready for Pickup', 'Collected', 'Completed', 'Expired', 'Cancelled')
         NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_donation_donor
    FOREIGN KEY (donor_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_donation_ngo
    FOREIGN KEY (assigned_ngo_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. Donation Requests (NGOs requesting available donations)
CREATE TABLE IF NOT EXISTS donation_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_code VARCHAR(32) NOT NULL UNIQUE,
  donation_id INT NOT NULL,
  ngo_id INT NOT NULL,
  status ENUM('Pending', 'Accepted', 'Rejected') NOT NULL DEFAULT 'Pending',
  notes VARCHAR(255),
  requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  CONSTRAINT fk_req_donation
    FOREIGN KEY (donation_id) REFERENCES food_donations(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_req_ngo
    FOREIGN KEY (ngo_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT uq_ngo_donation UNIQUE (donation_id, ngo_id)
) ENGINE=InnoDB;

-- 6. Donation Status History (Audit trail for 5-stage tracking)
CREATE TABLE IF NOT EXISTS donation_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donation_id INT NOT NULL,
  status ENUM('Pending', 'Accepted', 'Ready for Pickup', 'Collected', 'Completed', 'Expired', 'Cancelled') NOT NULL,
  changed_by INT NULL,
  note VARCHAR(255),
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_hist_donation
    FOREIGN KEY (donation_id) REFERENCES food_donations(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_hist_user
    FOREIGN KEY (changed_by) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Database-Backed User Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'general',
  related_code VARCHAR(32) NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. NGO Food Requirements
CREATE TABLE IF NOT EXISTS ngo_food_requirements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  requirement_code VARCHAR(32) NOT NULL UNIQUE,
  ngo_id INT NOT NULL,
  category VARCHAR(80) NOT NULL,
  food_item VARCHAR(160) NOT NULL,
  required_quantity VARCHAR(80) NOT NULL,
  people_to_serve INT NOT NULL,
  location VARCHAR(255) NOT NULL,
  required_date DATE NOT NULL,
  description TEXT,
  status ENUM('Open', 'Fulfilled', 'Closed') NOT NULL DEFAULT 'Open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_req_ngo_user
    FOREIGN KEY (ngo_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Donor Responses to NGO Food Requirements
CREATE TABLE IF NOT EXISTS requirement_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  requirement_id INT NOT NULL,
  donor_id INT NOT NULL,
  message VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_resp_req
    FOREIGN KEY (requirement_id) REFERENCES ngo_food_requirements(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_resp_donor
    FOREIGN KEY (donor_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Food Rescue Halfway Alerts (Prevents duplicate alerts)
CREATE TABLE IF NOT EXISTS food_rescue_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donation_id INT NOT NULL UNIQUE,
  halfway_at DATETIME NOT NULL,
  alert_sent BOOLEAN NOT NULL DEFAULT FALSE,
  rescue_action ENUM('None', 'Notified_NGOs', 'Listed_Marketplace', 'Expired') NOT NULL DEFAULT 'None',
  triggered_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rescue_donation
    FOREIGN KEY (donation_id) REFERENCES food_donations(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Discounted Food Marketplace Listings
CREATE TABLE IF NOT EXISTS marketplace_listings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  listing_code VARCHAR(32) NOT NULL UNIQUE,
  donation_id INT NULL,
  donor_id INT NOT NULL,
  food_name VARCHAR(180) NOT NULL,
  category VARCHAR(80) NOT NULL,
  original_price DECIMAL(10,2) NOT NULL,
  discounted_price DECIMAL(10,2) NOT NULL,
  quantity_available INT NOT NULL,
  pickup_location VARCHAR(255) NOT NULL,
  safe_pickup_deadline DATETIME NOT NULL,
  description TEXT,
  food_image MEDIUMTEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mkt_donation
    FOREIGN KEY (donation_id) REFERENCES food_donations(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_mkt_donor
    FOREIGN KEY (donor_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. Marketplace Pickup Reservation Orders (No fake online payment)
CREATE TABLE IF NOT EXISTS marketplace_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(32) NOT NULL UNIQUE,
  listing_id INT NOT NULL,
  buyer_name VARCHAR(120) NOT NULL,
  buyer_contact VARCHAR(80) NOT NULL,
  quantity INT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status ENUM('Reserved_Pay_At_Pickup', 'Picked_Up', 'Cancelled') NOT NULL DEFAULT 'Reserved_Pay_At_Pickup',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_listing
    FOREIGN KEY (listing_id) REFERENCES marketplace_listings(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
