const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const mlService = require('../services/mlService');
const simulationService = require('../services/simulationService');
const { calculateLossMetrics } = require('../utils/lossCalculator');
const env = require('../config/env');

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
    const { zone_id, pressure_bar, airflow_lpm, power_kw, temperature_c, production_load_pct, runtime_hours } = req.body;
    if (!Number.isInteger(Number(zone_id)) || Number(zone_id) <= 0) {
      return res.status(400).json({ success: false, message: 'zone_id must be a positive integer.' });
    }
    const values = { pressure_bar, airflow_lpm, power_kw, temperature_c, production_load_pct, runtime_hours };
    const invalid = Object.entries(values).filter(([, value]) => value == null || !Number.isFinite(Number(value)));
    if (invalid.length) {
      return res.status(400).json({ success: false, message: `Finite numeric values are required for: ${invalid.map(([key]) => key).join(', ')}.` });
    }
    if (Number(pressure_bar) < 0 || Number(pressure_bar) > 20 ||
        Number(airflow_lpm) < 0 || Number(airflow_lpm) > 5000 ||
        Number(power_kw) < 0 || Number(power_kw) > 500 ||
        Number(temperature_c) < -20 || Number(temperature_c) > 120 ||
        Number(production_load_pct) < 0 || Number(production_load_pct) > 100 ||
        Number(runtime_hours) < 0) {
      return res.status(400).json({ success: false, message: 'One or more readings are outside the supported operating range.' });
    }

    const zones = await query('SELECT * FROM monitoring_zones WHERE id = ?', [Number(zone_id)]);
    if (!zones.length) return res.status(404).json({ success: false, message: 'Monitoring zone not found.' });
    const zone = zones[0];
    const compressors = zone.compressor_id
      ? await query('SELECT * FROM compressors WHERE id = ?', [zone.compressor_id])
      : [];
    const compressor = compressors[0];
    if (!compressor) return res.status(409).json({ success: false, message: 'The monitoring zone has no configured compressor.' });

    const reading = {
      zone_id: zone.id,
      compressor_id: compressor.id,
      pressure_bar: Number(pressure_bar),
      airflow_lpm: Number(airflow_lpm),
      power_kw: Number(power_kw),
      temperature_c: Number(temperature_c),
      production_load_pct: Number(production_load_pct),
      runtime_hours: Number(runtime_hours),
      is_simulated: 0,
      recorded_at: new Date().toISOString()
    };
    const detection = await mlService.analyzeReading(
      reading,
      zone.baseline_flow_lpm,
      zone.normal_operating_pressure_bar
    );
    const lossMetrics = calculateLossMetrics({
      actualFlowLpm: reading.airflow_lpm,
      expectedFlowLpm: detection.expected_airflow_lpm,
      operatingHours: 24,
      sec: compressor.specific_energy_sec || env.DEFAULT_COMPRESSOR_SEC,
      tariff: env.DEFAULT_ELECTRICITY_TARIFF,
      co2Factor: env.DEFAULT_CO2_FACTOR
    });
    const result = await query(
      'INSERT INTO sensor_readings (zone_id, compressor_id, pressure_bar, airflow_lpm, power_kw, temperature_c, runtime_hours, production_load_pct, is_simulated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [zone.id, compressor.id, reading.pressure_bar, reading.airflow_lpm, reading.power_kw, reading.temperature_c, reading.runtime_hours, reading.production_load_pct, 0]
    );
    await query(
      'INSERT INTO detection_results (reading_id, zone_id, compressor_id, is_anomaly, anomaly_score, leak_probability, severity, pattern_explanation, model_used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [result.insertId, zone.id, compressor.id, Number(detection.is_anomaly), detection.anomaly_score, detection.leak_probability, detection.severity, detection.pattern_explanation, detection.model_used]
    );
    await simulationService.saveDailyEnergyEstimate(zone, compressor, reading, detection, lossMetrics);
    simulationService.publishReading(zone, reading, detection, lossMetrics);
    if (detection.is_anomaly && detection.severity !== 'NORMAL') {
      await simulationService.handleAlertAndRecommendation(zone, compressor, reading, detection, lossMetrics);
    }
    res.status(201).json({
      success: true,
      message: 'Measured reading recorded and analyzed.',
      id: result.insertId,
      is_simulated: false,
      detection,
      lossMetrics
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

