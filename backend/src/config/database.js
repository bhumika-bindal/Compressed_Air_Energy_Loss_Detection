const mysql = require('mysql2/promise');
const env = require('./env');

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
  memoryStore.users = [];
  autoIds.users = 1;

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
    { id: 5, key_name: 'alert_cooldown_mins', key_value: '15', description: 'Minutes between repeat alerts' },
    { id: 6, key_name: 'simulation_interval_ms', key_value: String(env.SIMULATION_INTERVAL_MS), description: 'Sensor telemetry interval in milliseconds' }
  ];
  autoIds.system_settings = 7;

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

    connection.release();
  } catch (err) {
    console.warn(`[Database] MySQL unavailable (${err.code || 'connection error'}); using volatile in-memory demo storage.`);
    isMySqlConnected = false;
    if (pool) {
      await pool.end().catch(() => {});
      pool = null;
    }
    await seedMemoryStore();
    console.warn('[Database] Changes in this mode are lost when the process stops.');
  }
}

// Small SQL subset used by this application when MySQL is unavailable.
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

  const sqlClean = sql.trim();
  const tableName = sqlClean.match(/(?:FROM|INTO|UPDATE|DELETE FROM)\s+([a-z_]+)/i)?.[1]?.toLowerCase();
  if (!tableName || !Object.prototype.hasOwnProperty.call(memoryStore, tableName)) {
    throw new Error(`In-memory storage does not support this query: ${sqlClean}`);
  }
  const records = memoryStore[tableName];

  if (/^SELECT\b/i.test(sqlClean)) {
    let result = records.slice();
    const where = sqlClean.match(/\bWHERE\s+([a-z_]+)\s*=\s*\?/i);
    if (where) {
      const parameterIndex = (sqlClean.slice(0, where.index).match(/\?/g) || []).length;
      const expected = params[parameterIndex];
      result = result.filter(record => String(record[where[1]]) === String(expected));
    }
    const order = sqlClean.match(/\bORDER BY\s+([a-z_]+)(?:\s+(ASC|DESC))?/i);
    if (order) {
      const key = order[1];
      const direction = order[2]?.toUpperCase() === 'DESC' ? -1 : 1;
      result.sort((a, b) => {
        const left = a[key];
        const right = b[key];
        if (left == null || right == null) return left == null ? 1 : -1;
        const numeric = Number(left) - Number(right);
        const comparison = Number.isNaN(numeric) ? String(left).localeCompare(String(right)) : numeric;
        return comparison * direction;
      });
    }
    const limit = sqlClean.match(/\bLIMIT\s+(\d+)/i);
    result = limit ? result.slice(0, Number(limit[1])) : result;
    const projection = sqlClean.match(/^SELECT\s+(.+?)\s+FROM\b/i)?.[1]?.trim();
    if (projection && projection !== '*') {
      const columns = projection.split(',').map(column => column.trim().split(/\s+AS\s+/i)[0].replace(/`/g, ''));
      return result.map(record => Object.fromEntries(columns.map(column => [column, record[column]])));
    }
    return result;
  }

  if (/^INSERT INTO\b/i.test(sqlClean)) {
    const insert = sqlClean.match(/^INSERT INTO\s+[a-z_]+\s*\(([^)]+)\)/i);
    if (!insert) throw new Error(`Unsupported in-memory insert: ${sqlClean}`);
    const columns = insert[1].split(',').map(column => column.trim().replace(/`/g, ''));
    const id = autoIds[tableName]++;
    const now = new Date().toISOString();
    const record = { id, created_at: now };
    columns.forEach((column, index) => { record[column] = params[index]; });
    if (tableName === 'sensor_readings') record.recorded_at = now;
    if (tableName === 'alerts') {
      record.status = 'UNREAD';
      record.acknowledged_by = null;
      record.acknowledged_at = null;
    }
    if (tableName === 'maintenance_recommendations') record.status = 'PENDING';
    records.push(record);
    return { insertId: id, affectedRows: 1 };
  }

  if (/^UPDATE\b/i.test(sqlClean)) {
    const update = sqlClean.match(/^UPDATE\s+[a-z_]+\s+SET\s+(.+?)\s+WHERE\s+([a-z_]+)\s*=\s*\?/i);
    if (!update) throw new Error(`Unsupported in-memory update: ${sqlClean}`);
    const assignments = [...update[1].matchAll(/([a-z_]+)\s*=\s*\?/gi)];
    const whereIndex = (sqlClean.slice(0, update.index + update[0].lastIndexOf('WHERE')).match(/\?/g) || []).length;
    const target = params[whereIndex];
    const record = records.find(item => String(item[update[2]]) === String(target));
    if (!record) return { affectedRows: 0 };
    assignments.forEach((assignment, index) => { record[assignment[1]] = params[index]; });
    if (tableName === 'alerts' && assignments.some(item => item[1].toLowerCase() === 'acknowledged_by')) {
      record.acknowledged_at = new Date().toISOString();
    }
    return { affectedRows: 1 };
  }

  if (/^DELETE FROM\b/i.test(sqlClean)) {
    const deletion = sqlClean.match(/^DELETE FROM\s+[a-z_]+\s+WHERE\s+([a-z_]+)\s*=\s*\?/i);
    if (!deletion) throw new Error(`Unsupported in-memory delete: ${sqlClean}`);
    const index = records.findIndex(item => String(item[deletion[1]]) === String(params[0]));
    if (index < 0) return { affectedRows: 0 };
    const [deleted] = records.splice(index, 1);
    if (tableName === 'compressors') {
      ['monitoring_zones', 'sensor_readings', 'detection_results', 'leakage_events', 'energy_loss_records', 'maintenance_recommendations', 'alerts']
        .forEach(name => memoryStore[name].forEach(record => {
          if (String(record.compressor_id) === String(deleted.id)) record.compressor_id = null;
        }));
    }
    return { affectedRows: 1 };
  }

  throw new Error(`Unsupported in-memory query: ${sqlClean}`);
}

module.exports = {
  initializeDatabase,
  query,
  getIsMySqlConnected: () => isMySqlConnected,
  getStorageMode: () => isMySqlConnected ? 'mysql' : 'volatile-memory',
  getMemoryStore: () => memoryStore
};

