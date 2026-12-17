-- ============================================================================
-- AI-Based Compressed-Air Energy Loss Detection & Optimization System
-- Database Schema (MySQL 8.0 Compatible)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS compressed_air_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE compressed_air_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Operator',
    department VARCHAR(100) DEFAULT 'Industrial Operations',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_email (email)
) ENGINE=InnoDB;

-- 2. Compressors Table
CREATE TABLE IF NOT EXISTS compressors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(100) NOT NULL,
    rated_capacity_cfm DECIMAL(10,2) NOT NULL,
    operating_pressure_bar DECIMAL(5,2) NOT NULL,
    power_rating_kw DECIMAL(10,2) NOT NULL,
    specific_energy_sec DECIMAL(6,4) DEFAULT 0.1200, -- kWh per m3 at rated pressure
    status VARCHAR(30) NOT NULL DEFAULT 'RUNNING',
    installation_date DATE,
    last_service_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_comp_status (status)
) ENGINE=InnoDB;

-- 3. Monitoring Zones Table
CREATE TABLE IF NOT EXISTS monitoring_zones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    compressor_id INT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    building VARCHAR(100) NOT NULL,
    floor VARCHAR(50) NOT NULL,
    description TEXT,
    baseline_flow_lpm DECIMAL(10,2) NOT NULL DEFAULT 350.00,
    normal_operating_pressure_bar DECIMAL(5,2) NOT NULL DEFAULT 6.50,
    critical_threshold_flow DECIMAL(10,2) NOT NULL DEFAULT 700.00,
    status VARCHAR(30) NOT NULL DEFAULT 'HEALTHY',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_zone_status (status)
) ENGINE=InnoDB;

-- 4. Sensors Table
CREATE TABLE IF NOT EXISTS sensors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NOT NULL,
    sensor_code VARCHAR(50) NOT NULL UNIQUE,
    sensor_type VARCHAR(50) NOT NULL, -- PRESSURE, FLOW_RATE, POWER_KW, TEMPERATURE, RUNTIME
    unit VARCHAR(20) NOT NULL,
    min_range DECIMAL(10,2) DEFAULT 0.00,
    max_range DECIMAL(10,2) DEFAULT 1000.00,
    calibration_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    INDEX idx_sensor_zone (zone_id)
) ENGINE=InnoDB;

-- 5. Sensor Readings Table (Time Series)
CREATE TABLE IF NOT EXISTS sensor_readings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NOT NULL,
    compressor_id INT NULL,
    pressure_bar DECIMAL(6,2) NOT NULL,
    airflow_lpm DECIMAL(10,2) NOT NULL,
    power_kw DECIMAL(8,2) NOT NULL,
    temperature_c DECIMAL(5,2) NOT NULL,
    runtime_hours DECIMAL(10,2) NOT NULL,
    production_load_pct DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    is_simulated TINYINT(1) NOT NULL DEFAULT 1,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_reading_zone_time (zone_id, recorded_at),
    INDEX idx_reading_comp_time (compressor_id, recorded_at)
) ENGINE=InnoDB;

-- 6. AI Detection Results Table
CREATE TABLE IF NOT EXISTS detection_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reading_id BIGINT NULL,
    zone_id INT NOT NULL,
    compressor_id INT NULL,
    is_anomaly TINYINT(1) NOT NULL DEFAULT 0,
    anomaly_score DECIMAL(6,4) NOT NULL,
    leak_probability DECIMAL(5,4) NOT NULL,
    severity VARCHAR(30) NOT NULL, -- NORMAL, MINOR, MODERATE, CRITICAL
    pattern_explanation TEXT,
    model_used VARCHAR(50) DEFAULT 'IsolationForest_v1',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_detection_zone_time (zone_id, created_at)
) ENGINE=InnoDB;

-- 7. Leakage Events Table
CREATE TABLE IF NOT EXISTS leakage_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NOT NULL,
    compressor_id INT NULL,
    start_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, INVESTIGATING, REPAIRED, FALSE_ALARM
    max_leak_rate_lpm DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_air_loss_liters DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_energy_loss_kwh DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_cost_inr DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    severity VARCHAR(30) NOT NULL,
    detected_by VARCHAR(50) DEFAULT 'AI_DETECTION_ENGINE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_leak_status (status)
) ENGINE=InnoDB;

-- 8. Energy Loss Records Table (Daily / Aggregations)
CREATE TABLE IF NOT EXISTS energy_loss_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NOT NULL,
    compressor_id INT NULL,
    date DATE NOT NULL,
    expected_flow_lpm DECIMAL(10,2) NOT NULL,
    actual_flow_lpm DECIMAL(10,2) NOT NULL,
    wasted_flow_lpm DECIMAL(10,2) NOT NULL,
    energy_wasted_kwh DECIMAL(10,2) NOT NULL,
    cost_wasted_inr DECIMAL(10,2) NOT NULL,
    co2_kg DECIMAL(10,2) NOT NULL,
    operating_hours DECIMAL(5,2) DEFAULT 24.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_energy_zone_date (zone_id, date)
) ENGINE=InnoDB;

-- 9. Maintenance Recommendations Table
CREATE TABLE IF NOT EXISTS maintenance_recommendations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NOT NULL,
    compressor_id INT NULL,
    issue_title VARCHAR(150) NOT NULL,
    probable_cause TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    severity VARCHAR(30) NOT NULL, -- MINOR, MODERATE, CRITICAL
    maintenance_priority INT NOT NULL DEFAULT 3, -- 1 (Urgent), 2 (High), 3 (Medium), 4 (Low)
    estimated_monthly_loss_inr DECIMAL(10,2) NOT NULL,
    estimated_repair_cost_inr DECIMAL(10,2) NOT NULL,
    roi_payback_days DECIMAL(6,1) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, SCHEDULED, IN_PROGRESS, RESOLVED
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_rec_status (status, maintenance_priority)
) ENGINE=InnoDB;

-- 10. Maintenance Records Table
CREATE TABLE IF NOT EXISTS maintenance_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recommendation_id INT NULL,
    zone_id INT NOT NULL,
    technician_name VARCHAR(100) NOT NULL,
    action_taken TEXT NOT NULL,
    parts_replaced TEXT,
    cost_inr DECIMAL(10,2) DEFAULT 0.00,
    resolved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (recommendation_id) REFERENCES maintenance_recommendations(id) ON DELETE SET NULL,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Alerts Table
CREATE TABLE IF NOT EXISTS alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_id INT NULL,
    compressor_id INT NULL,
    category VARCHAR(50) NOT NULL,
    severity VARCHAR(30) NOT NULL, -- INFO, WARNING, CRITICAL
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'UNREAD', -- UNREAD, ACKNOWLEDGED, RESOLVED
    acknowledged_by VARCHAR(100) NULL,
    acknowledged_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES monitoring_zones(id) ON DELETE CASCADE,
    FOREIGN KEY (compressor_id) REFERENCES compressors(id) ON DELETE SET NULL,
    INDEX idx_alerts_state (status, severity, created_at)
) ENGINE=InnoDB;

-- 12. System Settings Table
CREATE TABLE IF NOT EXISTS system_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    key_name VARCHAR(100) NOT NULL UNIQUE,
    key_value VARCHAR(255) NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

