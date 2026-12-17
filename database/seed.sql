-- ============================================================================
-- Seed Data for Compressed-Air Energy Loss Detection System
-- ============================================================================

USE compressed_air_db;

-- 1. Users (Passwords hashed with bcrypt: admin123, engineer123, manager123)
-- Hash for 'admin123': $2a$10$n94D3V8mR4xHQq1e1p4S0eqsC4l2s4R49bZ2vE/9tI7gqH/H6U27G
-- Or standard bcrypt hash '$2b$10$EpRnTzVlqHNP0.fUbXUwSOyuiXe/QLSUG6x8ek5YXY9D359b.fvtu'
INSERT INTO users (id, email, password_hash, full_name, role, department) VALUES
(1, 'admin@hcl-energy.com', '$2b$10$X8OcfjXbB2p0xYv7XN0rxe3y/8H4P0/1O4YQe299bZ2vE9tI7gqHG', 'Dr. Arvind Sharma', 'Plant_Manager', 'Energy & Operations Strategy'),
(2, 'engineer@hcl-energy.com', '$2b$10$X8OcfjXbB2p0xYv7XN0rxe3y/8H4P0/1O4YQe299bZ2vE9tI7gqHG', 'Bhumika Bindal', 'Energy_Engineer', 'Plant Utilities & Automation'),
(3, 'maintenance@hcl-energy.com', '$2b$10$X8OcfjXbB2p0xYv7XN0rxe3y/8H4P0/1O4YQe299bZ2vE9tI7gqHG', 'Rajesh Verma', 'Maintenance_Lead', 'Pneumatics & Mechanical Systems')
ON DUPLICATE KEY UPDATE full_name=VALUES(full_name);

-- 2. Compressors (5 Industrial Compressors)
INSERT INTO compressors (id, code, name, location, rated_capacity_cfm, operating_pressure_bar, power_rating_kw, specific_energy_sec, status, installation_date, last_service_date) VALUES
(1, 'CMP-01', 'Atlas Copco GA 75+ VSD', 'Compressor Bay A - Main Utility', 525.00, 7.20, 75.00, 0.1180, 'RUNNING', '2022-03-15', '2026-08-10'),
(2, 'CMP-02', 'Ingersoll Rand R90i Fixed', 'Compressor Bay A - Heavy Utility', 640.00, 7.00, 90.00, 0.1240, 'RUNNING', '2021-07-20', '2026-07-15'),
(3, 'CMP-03', 'Kaeser CSD 105 Rotary Screw', 'Compressor Bay B - Precision Lab', 710.00, 7.50, 110.00, 0.1150, 'RUNNING', '2023-01-10', '2026-09-02'),
(4, 'CMP-04', 'ELGi EG 55 Premium', 'Compressor Bay B - Assembly Line', 380.00, 6.80, 55.00, 0.1210, 'STANDBY', '2023-06-18', '2026-06-25'),
(5, 'CMP-05', 'Chicago Pneumatic CPVS 75', 'Compressor Bay C - Packaging Plant', 490.00, 7.00, 75.00, 0.1220, 'MAINTENANCE', '2022-11-05', '2026-10-12')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- 3. Monitoring Zones (10 Strategic Industrial Zones)
INSERT INTO monitoring_zones (id, compressor_id, code, name, building, floor, description, baseline_flow_lpm, normal_operating_pressure_bar, critical_threshold_flow, status) VALUES
(1, 1, 'ZONE-01', 'Automated CNC Milling Cell', 'Building 1 - Machining', 'Ground Floor', 'Heavy pneumatic clamps and spindle purge systems', 420.00, 6.80, 700.00, 'HEALTHY'),
(2, 1, 'ZONE-02', 'Robotic Spot Welding Line', 'Building 1 - Fabrication', 'Ground Floor', 'Pneumatic cylinder actuations and cooling jets', 510.00, 6.70, 850.00, 'HEALTHY'),
(3, 1, 'ZONE-03', 'Pneumatic Conveyor & Pick-and-Place', 'Building 2 - Assembly', '1st Floor', 'High-frequency solenoid valves, pushers, and vacuum ejectors', 380.00, 6.60, 620.00, 'CRITICAL'),
(4, 2, 'ZONE-04', 'Surface Finishing & Sand Blasting', 'Building 2 - Prep Plant', 'Ground Floor', 'Heavy blast nozzles and air dust filtration sweep', 650.00, 7.00, 950.00, 'WARNING'),
(5, 2, 'ZONE-05', 'Electrostatic Paint Booth', 'Building 2 - Finishing', '2nd Floor', 'Constant atomization air supply and curtain air purge', 480.00, 6.50, 750.00, 'HEALTHY'),
(6, 3, 'ZONE-06', 'High-Speed Bottling & Capping Line', 'Building 3 - Packaging', 'Ground Floor', 'Continuous air indexers, filling pistons, cap press', 580.00, 6.90, 880.00, 'HEALTHY'),
(7, 3, 'ZONE-07', 'Carton Erecting & Sealing Bay', 'Building 3 - Packaging', 'Ground Floor', 'Vacuum cups, folder arms, hot melt glue pressurizer', 320.00, 6.40, 520.00, 'WARNING'),
(8, 4, 'ZONE-08', 'SMT Cleanroom Nitrogen & Air Assist', 'Building 4 - Electronics', '1st Floor', 'High-purity dry air for reflow oven and pick-place', 220.00, 6.20, 380.00, 'HEALTHY'),
(9, 4, 'ZONE-09', 'Pneumatic Press & Stamping Shop', 'Building 1 - Press Bay', 'Ground Floor', 'Intermittent high force pneumatic punch presses', 590.00, 7.10, 920.00, 'HEALTHY'),
(10, 5, 'ZONE-10', 'Palletizing & Stretch Wrapping Bay', 'Building 3 - Warehouse', 'Loading Bay', 'Heavy end-of-line pallet transfer pistons and stretch wrap tensioners', 350.00, 6.50, 580.00, 'HEALTHY')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- 4. Sensors (Mapped to Zones)
INSERT INTO sensors (id, zone_id, sensor_code, sensor_type, unit, min_range, max_range, calibration_date, status) VALUES
(1, 1, 'SEN-P-Z01', 'PRESSURE', 'bar', 0.00, 16.00, '2026-05-10', 'ACTIVE'),
(2, 1, 'SEN-F-Z01', 'FLOW_RATE', 'L/min', 0.00, 2000.00, '2026-05-10', 'ACTIVE'),
(3, 2, 'SEN-P-Z02', 'PRESSURE', 'bar', 0.00, 16.00, '2026-04-12', 'ACTIVE'),
(4, 2, 'SEN-F-Z02', 'FLOW_RATE', 'L/min', 0.00, 2000.00, '2026-04-12', 'ACTIVE'),
(5, 3, 'SEN-P-Z03', 'PRESSURE', 'bar', 0.00, 16.00, '2026-06-01', 'ACTIVE'),
(6, 3, 'SEN-F-Z03', 'FLOW_RATE', 'L/min', 0.00, 2000.00, '2026-06-01', 'ACTIVE'),
(7, 3, 'SEN-PWR-Z03', 'POWER_KW', 'kW', 0.00, 150.00, '2026-06-01', 'ACTIVE'),
(8, 4, 'SEN-P-Z04', 'PRESSURE', 'bar', 0.00, 16.00, '2026-03-20', 'ACTIVE'),
(9, 4, 'SEN-F-Z04', 'FLOW_RATE', 'L/min', 0.00, 2000.00, '2026-03-20', 'ACTIVE'),
(10, 7, 'SEN-P-Z07', 'PRESSURE', 'bar', 0.00, 16.00, '2026-05-18', 'ACTIVE'),
(11, 7, 'SEN-F-Z07', 'FLOW_RATE', 'L/min', 0.00, 2000.00, '2026-05-18', 'ACTIVE')
ON DUPLICATE KEY UPDATE sensor_code=VALUES(sensor_code);

-- 5. System Settings
INSERT INTO system_settings (key_name, key_value, description) VALUES
('electricity_tariff_inr', '8.50', 'Industrial commercial power tariff rate in INR per kWh'),
('co2_emission_factor_kg', '0.71', 'Average grid carbon intensity in kg CO2 per kWh'),
('compressor_default_sec', '0.1200', 'Nominal specific energy consumption (kWh per cubic meter at 7 bar)'),
('simulation_active', '1', 'Flag indicating if IoT sensor simulation loop is active'),
('simulation_interval_ms', '3000', 'Sensor reading telemetry generation interval in milliseconds'),
('alert_cooldown_mins', '15', 'Minimum minutes between repeated alert generation for identical zone'),
('ai_model_active', 'IsolationForest_v1', 'Currently active AI anomaly detection engine')
ON DUPLICATE KEY UPDATE key_value=VALUES(key_value);

-- 6. Initial Active Alerts
INSERT INTO alerts (id, zone_id, compressor_id, category, severity, title, message, status) VALUES
(1, 3, 1, 'CRITICAL_LEAK', 'CRITICAL', 'Severe Continuous Leak Detected in Zone 03', 'Zone 03 (Pneumatic Conveyor) airflow has exceeded baseline by 46% (685 L/min vs 380 L/min baseline) with sudden pressure drop to 5.75 bar while production load remained at 40%. Estimated daily energy loss is ₹1,120.', 'UNREAD'),
(2, 7, 3, 'MODERATE_LEAK', 'WARNING', 'Gradual Leakage Detected in Zone 07 Sealing Bay', 'Zone 07 is exhibiting slow pressure decay (-0.45 bar) and persistent off-hour air consumption of 160 L/min during idle shifts. Probable worn valve seals.', 'UNREAD'),
(3, 4, 2, 'ABNORMAL_PRESSURE', 'WARNING', 'Pressure Oscillation Detected in Zone 04', 'Fluctuations exceeding ±0.8 bar detected downstream of regulator SEN-P-Z04. Possible regulator membrane fatigue or pipeline restriction.', 'ACKNOWLEDGED')
ON DUPLICATE KEY UPDATE title=VALUES(title);

-- 7. Active Maintenance Recommendations
INSERT INTO maintenance_recommendations (id, zone_id, compressor_id, issue_title, probable_cause, recommended_action, severity, maintenance_priority, estimated_monthly_loss_inr, estimated_repair_cost_inr, roi_payback_days, status) VALUES
(1, 3, 1, 'Pneumatic Quick-Connect Joint Fracture in Zone 03', 'High-vibration near conveyor indexer causing joint collar loosening and seal dislodgement on main 25mm feeder line.', 'Immediately isolate Zone 03 manifold valve B. Inspect quick-connect coupling, replace damaged Nitrile O-ring and push-in fitting. Check airline clamping brackets.', 'CRITICAL', 1, 33600.00, 1850.00, 1.6, 'PENDING'),
(2, 7, 3, 'Degraded Solenoid Valve Exhaust Seals in Zone 07', 'Continuous blow-by from solenoid valve exhaust port #3 on carton erection manifold due to particle contamination.', 'Ultrasonic leak inspect the 5/2 directional solenoid bank. Clean or replace spool seals on valve 3-SV-02. Install localized coalescing filter.', 'MODERATE', 2, 11450.00, 3200.00, 8.4, 'PENDING'),
(3, 4, 2, 'Worn Filter Regulator Lubricator (FRL) Diaphragm', 'Age-related diaphragm hardening causing air venting through relief valve port.', 'Service FRL unit 04-FR-1. Replace diaphragm rebuild kit and calibrate secondary pressure gauge to 6.8 bar.', 'MODERATE', 3, 7800.00, 2400.00, 9.2, 'SCHEDULED')
ON DUPLICATE KEY UPDATE issue_title=VALUES(issue_title);

-- 8. Historical Daily Energy Loss Records (Past 7 Days for Analytics)
INSERT INTO energy_loss_records (zone_id, compressor_id, date, expected_flow_lpm, actual_flow_lpm, wasted_flow_lpm, energy_wasted_kwh, cost_wasted_inr, co2_kg, operating_hours) VALUES
(3, 1, DATE_SUB(CURRENT_DATE, INTERVAL 6 DAY), 380.00, 490.00, 110.00, 18.96, 161.16, 13.46, 24.00),
(3, 1, DATE_SUB(CURRENT_DATE, INTERVAL 5 DAY), 380.00, 520.00, 140.00, 24.13, 205.11, 17.13, 24.00),
(3, 1, DATE_SUB(CURRENT_DATE, INTERVAL 4 DAY), 380.00, 570.00, 190.00, 32.75, 278.38, 23.25, 24.00),
(3, 1, DATE_SUB(CURRENT_DATE, INTERVAL 3 DAY), 380.00, 610.00, 230.00, 39.64, 336.94, 28.14, 24.00),
(3, 1, DATE_SUB(CURRENT_DATE, INTERVAL 2 DAY), 380.00, 640.00, 260.00, 44.81, 380.89, 31.82, 24.00),
(3, 1, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY), 380.00, 680.00, 300.00, 51.71, 439.54, 36.71, 24.00),
(7, 3, DATE_SUB(CURRENT_DATE, INTERVAL 3 DAY), 320.00, 410.00, 90.00, 15.51, 131.84, 11.01, 24.00),
(7, 3, DATE_SUB(CURRENT_DATE, INTERVAL 2 DAY), 320.00, 425.00, 105.00, 18.10, 153.85, 12.85, 24.00),
(7, 3, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY), 320.00, 440.00, 120.00, 20.68, 175.78, 14.68, 24.00)
ON DUPLICATE KEY UPDATE actual_flow_lpm=VALUES(actual_flow_lpm);

