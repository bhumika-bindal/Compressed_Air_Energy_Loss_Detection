const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const simulationService = require('../services/simulationService');

// GET /api/simulation/status
router.get('/status', verifyToken, (req, res) => {
  res.json({ success: true, data: simulationService.getStatus() });
});

// POST /api/simulation/start
router.post('/start', verifyToken, async (req, res) => {
  try {
    const result = await simulationService.start();
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/simulation/stop
router.post('/stop', verifyToken, (req, res) => {
  const result = simulationService.stop();
  res.json({ success: true, data: result });
});

// POST /api/simulation/trigger  { scenario: "zone03_sudden_leak" }
router.post('/trigger', verifyToken, async (req, res) => {
  try {
    const { scenario } = req.body;
    if (!scenario) return res.status(400).json({ success: false, message: 'Provide a scenario name.' });
    const result = await simulationService.triggerScenario(scenario);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/simulation/live  — latest telemetry snapshot (no DB query, instant)
router.get('/live', verifyToken, (req, res) => {
  res.json({ success: true, data: simulationService.getLiveTelemetry() });
});

module.exports = router;

