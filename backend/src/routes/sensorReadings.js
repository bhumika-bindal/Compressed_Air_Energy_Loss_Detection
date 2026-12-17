const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/sensor-readings?zoneId=3&limit=50
router.get('/', verifyToken, async (req, res) => {
  try {
    const { zoneId, limit = 50 } = req.query;
    let rows = zoneId
      ? await query('SELECT * FROM sensor_readings WHERE zone_id = ? ORDER BY id DESC', [zoneId])
      : await query('SELECT * FROM sensor_readings ORDER BY id DESC');
    rows = rows.slice(0, Number(limit));
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/sensor-readings  — manual sensor push (for testing or real hardware integration)
router.post('/', verifyToken, async (req, res) => {
  try {
    const { zone_id, compressor_id, pressure_bar, airflow_lpm, power_kw, temperature_c, production_load_pct, runtime_hours } = req.body;
    if (!zone_id || pressure_bar == null) {
      return res.status(400).json({ success: false, message: 'zone_id and pressure_bar are required.' });
    }
    const result = await query(
      'INSERT INTO sensor_readings (zone_id, compressor_id, pressure_bar, airflow_lpm, power_kw, temperature_c, runtime_hours, production_load_pct, is_simulated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [zone_id, compressor_id || 1, Number(pressure_bar), Number(airflow_lpm || 380), Number(power_kw || 45), Number(temperature_c || 38), Number(runtime_hours || 1000), Number(production_load_pct || 50), 0]
    );
    res.status(201).json({ success: true, message: 'Reading recorded.', id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

