const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { query } = require('../config/database');
const mlService = require('../services/mlService');
const simulationService = require('../services/simulationService');

// GET /api/detection/results?zoneId=3&latest=1
router.get('/results', verifyToken, async (req, res) => {
  try {
    const { zoneId, latest } = req.query;

    // If asking for "latest" return from in-memory live cache (instant)
    if (latest === '1') {
      const liveData = simulationService.getLiveTelemetry();
      let detections = liveData.detections || [];
      if (zoneId) {
        detections = detections.filter(d => String(d.zone_id) === String(zoneId));
      }
      return res.json({ success: true, source: 'live_cache', count: detections.length, data: detections });
    }

    // Otherwise fetch from DB/memory store
    let rows = zoneId
      ? await query('SELECT * FROM detection_results WHERE zone_id = ? ORDER BY id DESC', [zoneId])
      : await query('SELECT * FROM detection_results ORDER BY id DESC');

    rows = rows.slice(0, 200);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/detection/analyze  — ad-hoc single reading analysis
router.post('/analyze', verifyToken, async (req, res) => {
  try {
    const reading = req.body;
    const bounds = {
      pressure_bar: [0, 20],
      airflow_lpm: [0, 5000],
      power_kw: [0, 500],
      temperature_c: [-20, 120],
      production_load_pct: [0, 100]
    };
    const invalid = Object.entries(bounds).filter(([key, [min, max]]) => {
      const value = reading[key];
      return value == null || !Number.isFinite(Number(value)) || Number(value) < min || Number(value) > max;
    }).map(([key]) => key);
    if (invalid.length) {
      return res.status(400).json({ success: false, message: `Provide valid readings for: ${invalid.join(', ')}.` });
    }
    const baselineFlow = Number(reading.baseline_flow_lpm ?? 380);
    const baselinePressure = Number(reading.baseline_pressure_bar ?? 6.8);
    if (!Number.isFinite(baselineFlow) || baselineFlow <= 0 || !Number.isFinite(baselinePressure) || baselinePressure <= 0) {
      return res.status(400).json({ success: false, message: 'Baseline flow and pressure must be positive finite values.' });
    }
    const result = await mlService.analyzeReading(reading, baselineFlow, baselinePressure);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/detection/metrics  — ML model evaluation metrics
router.get('/metrics', verifyToken, async (req, res) => {
  try {
    const metrics = await mlService.getMetrics();
    res.json({ success: true, data: metrics });
  } catch (err) {
    res.status(503).json({ success: false, message: 'Model evaluation metrics are unavailable. Start the ML service and retry.' });
  }
});

module.exports = router;

