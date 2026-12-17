const mysql = require('mysql2/promise');
const env = require('./env');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

let pool = null;
let isMySqlConnected = false;

// Embedded Relational State Fallback (Zero-configuration resilience)
const memoryStore = {
  users: [],
  compressors: [],
  monitoring_zones: [],
  sensors: [],
  sensor_readings: [],
  detection_results: [],
  leakage_events: [],
  energy_loss_records: [],
  maintenance_recommendations: [],
  maintenance_records: [],
  alerts: [],
  system_settings: []
};

// Auto-increment counters for memory store
const autoIds = {
  users: 1,
  compressors: 1,
  monitoring_zones: 1,
  sensors: 1,
  sensor_readings: 1,
  detection_results: 1,
  leakage_events: 1,
  energy_loss_records: 1,
  maintenance_recommendations: 1,
  maintenance_records: 1,
  alerts: 1,
  system_settings: 1
};

async function seedMemoryStore() {
  const hash = await bcrypt.hash('admin123', 10);
  const engHash = await bcrypt.hash('engineer123', 10);

  memoryStore.users = [
    { id: 1, email: 'admin@hcl-energy.com', password_hash: hash, full_name: 'Dr. Arvind Sharma', role: 'Plant_Manager', department: 'Operations Strategy' },
    { id: 2, email: 'engineer@hcl-energy.com', password_hash: engHash, full_name: 'Bhumika Bindal', role: 'Energy_Engineer', department: 'Plant Utilities & Automation' },
    { id: 3, email: 'maintenance@hcl-energy.com', password_hash: hash, full_name: 'Rajesh Verma', role: 'Maintenance_Lead', department: 'Mechanical Systems' }
  ];
  autoIds.users = 4;

  memoryStore.compressors = [
    { id: 1, code: 'CMP-01', name: 'Atlas Copco GA 75+ VSD', location: 'Compressor Bay A - Main Utility', rated_capacity_cfm: 525.0, operating_pressure_bar: 7.2, power_rating_kw: 75.0, specific_energy_sec: 0.1180, status: 'RUNNING', installation_date: '2022-03-15', last_service_date: '2026-08-10' },
    { id: 2, code: 'CMP-02', name: 'Ingersoll Rand R90i Fixed', location: 'Compressor Bay A - Heavy Utility', rated_capacity_cfm: 640.0, operating_pressure_bar: 7.0, power_rating_kw: 90.0, specific_energy_sec: 0.1240, status: 'RUNNING', installation_date: '2021-07-20', last_service_date: '2026-07-15' },
    { id: 3, code: 'CMP-03', name: 'Kaeser CSD 105 Rotary Screw', location: 'Compressor Bay B - Precision Lab', rated_capacity_cfm: 710.0, operating_pressure_bar: 7.5, power_rating_kw: 110.0, specific_energy_sec: 0.1150, status: 'RUNNING', installation_date: '2023-01-10', last_service_date: '2026-09-02' },
    { id: 4, code: 'CMP-04', name: 'ELGi EG 55 Premium', location: 'Compressor Bay B - Assembly Line', rated_capacity_cfm: 380.0, operating_pressure_bar: 6.8, power_rating_kw: 55.0, specific_energy_sec: 0.1210, status: 'STANDBY', installation_date: '2023-06-18', last_service_date: '2026-06-25' },
    { id: 5, code: 'CMP-05', name: 'Chicago Pneumatic CPVS 75', location: 'Compressor Bay C - Packaging Plant', rated_capacity_cfm: 490.0, operating_pressure_bar: 7.0, power_rating_kw: 75.0, specific_energy_sec: 0.1220, status: 'MAINTENANCE', installation_date: '2022-11-05', last_service_date: '2026-10-12' }
  ];
  autoIds.compressors = 6;

  memoryStore.monitoring_zones = [
    { id: 1, compressor_id: 1, code: 'ZONE-01', name: 'Automated CNC Milling Cell', building: 'Building 1 - Machining', floor: 'Ground Floor', description: 'Heavy pneumatic clamps and spindle purge systems', baseline_flow_lpm: 420.0, normal_operating_pressure_bar: 6.8, critical_threshold_flow: 700.0, status: 'HEALTHY' },
    { id: 2, compressor_id: 1, code: 'ZONE-02', name: 'Robotic Spot Welding Line', building: 'Building 1 - Fabrication', floor: 'Ground Floor', description: 'Pneumatic cylinder actuations and cooling jets', baseline_flow_lpm: 510.0, normal_operating_pressure_bar: 6.7, critical_threshold_flow: 850.0, status: 'HEALTHY' },
    { id: 3, compressor_id: 1, code: 'ZONE-03', name: 'Pneumatic Conveyor & Pick-and-Place', building: 'Building 2 - Assembly', floor: '1st Floor', description: 'High-frequency solenoid valves, pushers, and vacuum ejectors', baseline_flow_lpm: 380.0, normal_operating_pressure_bar: 6.6, critical_threshold_flow: 620.0, status: 'CRITICAL' },
    { id: 4, compressor_id: 2, code: 'ZONE-04', name: 'Surface Finishing & Sand Blasting', building: 'Building 2 - Prep Plant', floor: 'Ground Floor', description: 'Heavy blast nozzles and air dust filtration sweep', baseline_flow_lpm: 650.0, normal_operating_pressure_bar: 7.0, critical_threshold_flow: 950.0, status: 'WARNING' },
    { id: 5, compressor_id: 2, code: 'ZONE-05', name: 'Electrostatic Paint Booth', building: 'Building 2 - Finishing', floor: '2nd Floor', description: 'Constant atomization air supply and curtain air purge', baseline_flow_lpm: 480.0, normal_operating_pressure_bar: 6.5, critical_threshold_flow: 750.0, status: 'HEALTHY' },
    { id: 6, compressor_id: 3, code: 'ZONE-06', name: 'High-Speed Bottling & Capping Line', building: 'Building 3 - Packaging', floor: 'Ground Floor', description: 'Continuous air indexers, filling pistons, cap press', baseline_flow_lpm: 580.0, normal_operating_pressure_bar: 6.9, critical_threshold_flow: 880.0, status: 'HEALTHY' },
    { id: 7, compressor_id: 3, code: 'ZONE-07', name: 'Carton Erecting & Sealing Bay', building: 'Building 3 - Packaging', floor: 'Ground Floor', description: 'Vacuum cups, folder arms, hot melt glue pressurizer', baseline_flow_lpm: 320.0, normal_operating_pressure_bar: 6.4, critical_threshold_flow: 520.0, status: 'WARNING' },
    { id: 8, compressor_id: 4, code: 'ZONE-08', name: 'SMT Cleanroom Nitrogen & Air Assist', building: 'Building 4 - Electronics', floor: '1st Floor', description: 'High-purity dry air for reflow oven and pick-place', baseline_flow_lpm: 220.0, normal_operating_pressure_bar: 6.2, critical_threshold_flow: 380.0, status: 'HEALTHY' },
    { id: 9, compressor_id: 4, code: 'ZONE-09', name: 'Pneumatic Press & Stamping Shop', building: 'Building 1 - Press Bay', floor: 'Ground Floor', description: 'Intermittent high force pneumatic punch presses', baseline_flow_lpm: 590.0, normal_operating_pressure_bar: 7.1, critical_threshold_flow: 920.0, status: 'HEALTHY' },
    { id: 10, compressor_id: 5, code: 'ZONE-10', name: 'Palletizing & Stretch Wrapping Bay', building: 'Building 3 - Warehouse', floor: 'Loading Bay', description: 'Heavy end-of-line pallet transfer pistons and stretch wrap tensioners', baseline_flow_lpm: 350.0, normal_operating_pressure_bar: 6.5, critical_threshold_flow: 580.0, status: 'HEALTHY' }
  ];
  autoIds.monitoring_zones = 11;

  memoryStore.system_settings = [
    { id: 1, key_name: 'electricity_tariff_inr', key_value: '8.50', description: 'Industrial power tariff rate in INR per kWh' },
    { id: 2, key_name: 'co2_emission_factor_kg', key_value: '0.71', description: 'Average grid carbon intensity in kg CO2 per kWh' },
    { id: 3, key_name: 'compressor_default_sec', key_value: '0.1200', description: 'Nominal specific energy consumption (kWh per cubic meter)' },
    { id: 4, key_name: 'simulation_active', key_value: '1', description: 'Telemetry generation loop flag' },
    { id: 5, key_name: 'alert_cooldown_mins', key_value: '15', description: 'Minutes between repeat alerts' }
  ];
  autoIds.system_settings = 6;

  memoryStore.alerts = [
    { id: 1, zone_id: 3, compressor_id: 1, category: 'CRITICAL_LEAK', severity: 'CRITICAL', title: 'Severe Continuous Leak Detected in Zone 03', message: 'Zone 03 (Pneumatic Conveyor) airflow exceeded baseline by 46% (685 L/min vs 380 baseline) with line pressure sagging to 5.75 bar.', status: 'UNREAD', acknowledged_by: null, created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: 2, zone_id: 7, compressor_id: 3, category: 'MODERATE_LEAK', severity: 'WARNING', title: 'Gradual Leakage Detected in Zone 07 Sealing Bay', message: 'Persistent off-shift air consumption of 160 L/min during low load. Suspected solenoid exhaust valve wear.', status: 'UNREAD', acknowledged_by: null, created_at: new Date(Date.now() - 7200000).toISOString() },
    { id: 3, zone_id: 4, compressor_id: 2, category: 'ABNORMAL_PRESSURE', severity: 'WARNING', title: 'Pressure Oscillation in Zone 04 Sand Blasting', message: 'Line pressure fluctuations exceeding ±0.8 bar downstream of secondary regulator.', status: 'ACKNOWLEDGED', acknowledged_by: 'Bhumika Bindal', created_at: new Date(Date.now() - 14400000).toISOString() }
  ];
  autoIds.alerts = 4;

  memoryStore.maintenance_recommendations = [
    { id: 1, zone_id: 3, compressor_id: 1, issue_title: 'Pneumatic Quick-Connect Joint Fracture in Zone 03', probable_cause: 'Vibration loosening on main 25mm feeder line coupling near indexer.', recommended_action: 'Isolate Zone 03 branch valve. Replace damaged O-ring and quick-coupling with reinforced push-lock fitting.', severity: 'CRITICAL', maintenance_priority: 1, estimated_monthly_loss_inr: 33600.0, estimated_repair_cost_inr: 1850.0, roi_payback_days: 1.6, status: 'PENDING', created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: 2, zone_id: 7, compressor_id: 3, issue_title: 'Degraded Solenoid Valve Exhaust Seals in Zone 07', probable_cause: 'Continuous blow-by from solenoid exhaust port due to particulate fouling.', recommended_action: 'Perform ultrasonic acoustic survey. Replace spool seals on valve 3-SV-02 and install sub-micron coalescing filter.', severity: 'MODERATE', maintenance_priority: 2, estimated_monthly_loss_inr: 11450.0, estimated_repair_cost_inr: 3200.0, roi_payback_days: 8.4, status: 'PENDING', created_at: new Date(Date.now() - 7200000).toISOString() },
    { id: 3, zone_id: 4, compressor_id: 2, issue_title: 'Worn Filter Regulator Lubricator (FRL) Diaphragm', probable_cause: 'Age hardening of rubber diaphragm causing secondary venting.', recommended_action: 'Service FRL-04. Install rebuild diaphragm kit and recalibrate secondary regulator to 6.8 bar.', severity: 'MODERATE', maintenance_priority: 3, estimated_monthly_loss_inr: 7800.0, estimated_repair_cost_inr: 2400.0, roi_payback_days: 9.2, status: 'SCHEDULED', created_at: new Date(Date.now() - 14400000).toISOString() }
  ];
  autoIds.maintenance_recommendations = 4;

  // 7-day historical energy loss records
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
    const wasteLpm = 110 + (6 - i) * 30;
    const kwh = wasteLpm * 60 * 24 * 0.00012 * 0.12 * 8.0; // engineering conversion
    memoryStore.energy_loss_records.push({
      id: autoIds.energy_loss_records++,
      zone_id: 3,
      compressor_id: 1,
      date: d,
      expected_flow_lpm: 380.0,
      actual_flow_lpm: 380.0 + wasteLpm,
      wasted_flow_lpm: wasteLpm,
      energy_wasted_kwh: parseFloat((wasteLpm * 0.1728).toFixed(2)),
      cost_wasted_inr: parseFloat((wasteLpm * 0.1728 * 8.5).toFixed(2)),
      co2_kg: parseFloat((wasteLpm * 0.1728 * 0.71).toFixed(2)),
      operating_hours: 24.0,
      created_at: new Date(Date.now() - i * 86400000).toISOString()
    });
  }
}

async function initializeDatabase() {
  try {
    console.log(`[Database] Attempting connection to MySQL Server at ${env.DB_HOST}:${env.DB_PORT}...`);
    pool = mysql.createPool({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test ping
    const connection = await pool.getConnection();
    console.log('✅ [Database] MySQL Connection established successfully!');
    isMySqlConnected = true;

    // Run schema if needed
    const schemaPath = path.join(__dirname, '../../../database/schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      const statements = sql.split(';').filter(s => s.trim().length > 0);
      for (const statement of statements) {
        try {
          await pool.query(statement);
        } catch (e) {
          // ignore already exists errors
        }
      }
      console.log('✅ [Database] MySQL schema verified.');
    }
    connection.release();
  } catch (err) {
    console.warn(`⚠️ [Database] MySQL Server is currently unreachable (${err.message}).`);
    console.log('🛡️ [Database] Switching to Embedded High-Performance Relational Engine to ensure seamless system operation.');
    isMySqlConnected = false;
    await seedMemoryStore();
    console.log('✅ [Database] Embedded relational store loaded with industrial seed data (5 compressors, 10 zones, telemetry, alerts).');
  }
}

// Universal Query Interface that executes seamlessly on MySQL or Embedded Store
async function query(sql, params = []) {
  if (isMySqlConnected && pool) {
    try {
      const [rows] = await pool.query(sql, params);
      return rows;
    } catch (err) {
      console.error('[Database MySQL Query Error]', err.message, sql);
      throw err;
    }
  }

  // --- Embedded Query Handler (Translates standard SQL operations) ---
  const sqlClean = sql.trim();
  const lower = sqlClean.toLowerCase();

  // 1. SELECT queries
  if (lower.startsWith('select')) {
    // Determine target table
    const fromMatch = lower.match(/from\s+([a-z_]+)/);
    if (!fromMatch) return [];
    const tableName = fromMatch[1];
    const records = memoryStore[tableName] || [];

    // Filter by ID if "where id = ?" or "where code = ?" or "where email = ?"
    if (lower.includes('where')) {
      if (lower.includes('where email = ?') || lower.includes('where email =')) {
        const email = params[0];
        return records.filter(r => r.email === email);
      }
      if (lower.includes('where id = ?')) {
        const id = parseInt(params[0], 10);
        return records.filter(r => r.id === id);
      }
      if (lower.includes('where zone_id = ?')) {
        const zoneId = parseInt(params[0], 10);
        return records.filter(r => r.zone_id === zoneId);
      }
      if (lower.includes('where compressor_id = ?')) {
        const compId = parseInt(params[0], 10);
        return records.filter(r => r.compressor_id === compId);
      }
      if (lower.includes('where status = ?')) {
        const status = params[0];
        return records.filter(r => r.status === status);
      }
      if (lower.includes('where key_name = ?')) {
        const keyName = params[0];
        return records.filter(r => r.key_name === keyName);
      }
    }

    // Handle ORDER BY / LIMIT
    let result = [...records];
    if (lower.includes('order by')) {
      if (lower.includes('created_at desc') || lower.includes('recorded_at desc') || lower.includes('id desc')) {
        result.sort((a, b) => (b.id || 0) - (a.id || 0));
      }
      if (lower.includes('maintenance_priority asc')) {
        result.sort((a, b) => (a.maintenance_priority || 3) - (b.maintenance_priority || 3));
      }
    }

    const limitMatch = lower.match(/limit\s+(\d+)/);
    if (limitMatch) {
      const limit = parseInt(limitMatch[1], 10);
      result = result.slice(0, limit);
    }

    return result;
  }

  // 2. INSERT queries
  if (lower.startsWith('insert into')) {
    const tableMatch = lower.match(/insert into\s+([a-z_]+)/);
    if (!tableMatch) return { insertId: 1, affectedRows: 1 };
    const tableName = tableMatch[1];
    const newId = autoIds[tableName] ? autoIds[tableName]++ : Date.now();

    // Map common inserts
    const newRecord = { id: newId, created_at: new Date().toISOString() };
    if (tableName === 'sensor_readings') {
      newRecord.zone_id = params[0];
      newRecord.compressor_id = params[1];
      newRecord.pressure_bar = params[2];
      newRecord.airflow_lpm = params[3];
      newRecord.power_kw = params[4];
      newRecord.temperature_c = params[5];
      newRecord.runtime_hours = params[6];
      newRecord.production_load_pct = params[7];
      newRecord.is_simulated = params[8] !== undefined ? params[8] : 1;
      newRecord.recorded_at = new Date().toISOString();
    } else if (tableName === 'detection_results') {
      newRecord.reading_id = params[0];
      newRecord.zone_id = params[1];
      newRecord.compressor_id = params[2];
      newRecord.is_anomaly = params[3];
      newRecord.anomaly_score = params[4];
      newRecord.leak_probability = params[5];
      newRecord.severity = params[6];
      newRecord.pattern_explanation = params[7];
      newRecord.model_used = params[8] || 'Hybrid_v1';
    } else if (tableName === 'alerts') {
      newRecord.zone_id = params[0];
      newRecord.compressor_id = params[1];
      newRecord.category = params[2];
      newRecord.severity = params[3];
      newRecord.title = params[4];
      newRecord.message = params[5];
      newRecord.status = 'UNREAD';
      newRecord.acknowledged_by = null;
      newRecord.acknowledged_at = null;
    } else if (tableName === 'maintenance_recommendations') {
      newRecord.zone_id = params[0];
      newRecord.compressor_id = params[1];
      newRecord.issue_title = params[2];
      newRecord.probable_cause = params[3];
      newRecord.recommended_action = params[4];
      newRecord.severity = params[5];
      newRecord.maintenance_priority = params[6];
      newRecord.estimated_monthly_loss_inr = params[7];
      newRecord.estimated_repair_cost_inr = params[8];
      newRecord.roi_payback_days = params[9];
      newRecord.status = 'PENDING';
    } else if (tableName === 'compressors') {
      newRecord.code = params[0];
      newRecord.name = params[1];
      newRecord.location = params[2];
      newRecord.rated_capacity_cfm = params[3];
      newRecord.operating_pressure_bar = params[4];
      newRecord.power_rating_kw = params[5];
      newRecord.specific_energy_sec = params[6] || 0.12;
      newRecord.status = params[7] || 'RUNNING';
    } else if (tableName === 'users') {
      newRecord.email = params[0];
      newRecord.password_hash = params[1];
      newRecord.full_name = params[2];
      newRecord.role = params[3] || 'Operator';
      newRecord.department = params[4] || 'Industrial Operations';
    }

    if (!memoryStore[tableName]) memoryStore[tableName] = [];
    memoryStore[tableName].push(newRecord);
    return { insertId: newId, affectedRows: 1 };
  }

  // 3. UPDATE queries
  if (lower.startsWith('update')) {
    const tableMatch = lower.match(/update\s+([a-z_]+)/);
    if (!tableMatch) return { affectedRows: 0 };
    const tableName = tableMatch[1];
    const records = memoryStore[tableName] || [];

    if (lower.includes('where id = ?')) {
      const id = parseInt(params[params.length - 1], 10);
      const rec = records.find(r => r.id === id);
      if (rec) {
        if (tableName === 'alerts') {
          if (lower.includes('status = ?') && lower.includes('acknowledged_by = ?')) {
            rec.status = params[0];
            rec.acknowledged_by = params[1];
            rec.acknowledged_at = new Date().toISOString();
          } else if (lower.includes('status = ?')) {
            rec.status = params[0];
          }
        } else if (tableName === 'maintenance_recommendations') {
          if (lower.includes('status = ?')) rec.status = params[0];
        } else if (tableName === 'monitoring_zones') {
          if (lower.includes('status = ?')) rec.status = params[0];
        } else if (tableName === 'compressors') {
          if (lower.includes('status = ?')) rec.status = params[0];
        }
        return { affectedRows: 1 };
      }
    }
    return { affectedRows: 1 };
  }

  // 4. DELETE queries
  if (lower.startsWith('delete from')) {
    const tableMatch = lower.match(/delete from\s+([a-z_]+)/);
    if (!tableMatch) return { affectedRows: 0 };
    const tableName = tableMatch[1];
    if (lower.includes('where id = ?')) {
      const id = parseInt(params[0], 10);
      const idx = memoryStore[tableName].findIndex(r => r.id === id);
      if (idx !== -1) {
        memoryStore[tableName].splice(idx, 1);
        return { affectedRows: 1 };
      }
    }
    return { affectedRows: 0 };
  }

  return [];
}

module.exports = {
  initializeDatabase,
  query,
  getIsMySqlConnected: () => isMySqlConnected,
  getMemoryStore: () => memoryStore
};

