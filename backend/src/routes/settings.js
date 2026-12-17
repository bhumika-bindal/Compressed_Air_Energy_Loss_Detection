const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const env = require('../config/env');
const simulationService = require('../services/simulationService');

const SETTING_RULES = {
  electricity_tariff_inr: { min: 0, max: 10000, apply: value => { env.DEFAULT_ELECTRICITY_TARIFF = value; } },
  co2_emission_factor_kg: { min: 0, max: 10, apply: value => { env.DEFAULT_CO2_FACTOR = value; } },
  compressor_default_sec: { min: 0.0001, max: 10, apply: value => { env.DEFAULT_COMPRESSOR_SEC = value; } },
  alert_cooldown_mins: { min: 1, max: 1440, apply: value => { env.ALERT_COOLDOWN_MINUTES = value; } },
  simulation_interval_ms: { min: 1000, max: 3600000, apply: value => {
    env.SIMULATION_INTERVAL_MS = value;
    simulationService.updateInterval(value);
  } }
};

// GET /api/settings
router.get('/', verifyToken, async (req, res) => {
  try {
    const settings = await query('SELECT * FROM system_settings ORDER BY id ASC');
    const map = {};
    settings.forEach(s => { map[s.key_name] = s.key_value; });
    res.json({ success: true, data: map, raw: settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/settings/:key
router.put('/:key', verifyToken, async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    const rule = SETTING_RULES[key];
    if (!rule) return res.status(400).json({ success: false, message: 'This setting is not editable.' });
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < rule.min || numericValue > rule.max) {
      return res.status(400).json({ success: false, message: `Value must be a number from ${rule.min} to ${rule.max}.` });
    }
    const existing = await query('SELECT id FROM system_settings WHERE key_name = ?', [key]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: `Setting '${key}' was not found.` });
    }
    await query('UPDATE system_settings SET key_value = ? WHERE key_name = ?', [String(numericValue), key]);
    rule.apply(numericValue);
    res.json({ success: true, message: `Setting '${key}' updated.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

