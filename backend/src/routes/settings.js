const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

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
    if (!value) return res.status(400).json({ success: false, message: 'value is required' });
    await query('UPDATE system_settings SET key_value = ? WHERE key_name = ?', [String(value), key]);
    res.json({ success: true, message: `Setting '${key}' updated.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

