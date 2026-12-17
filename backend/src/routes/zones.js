const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/zones
router.get('/', verifyToken, async (req, res) => {
  try {
    const zones = await query('SELECT * FROM monitoring_zones ORDER BY id ASC');
    const compressors = await query('SELECT id, name, code, status FROM compressors');
    const enriched = zones.map(z => ({
      ...z,
      compressor_name: (compressors.find(c => c.id === z.compressor_id) || {}).name || 'N/A'
    }));
    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/zones/:id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const zones = await query('SELECT * FROM monitoring_zones WHERE id = ?', [req.params.id]);
    if (!zones.length) return res.status(404).json({ success: false, message: 'Zone not found' });
    res.json({ success: true, data: zones[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

