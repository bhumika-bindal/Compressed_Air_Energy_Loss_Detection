const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/alerts?severity=CRITICAL&status=UNREAD
router.get('/', verifyToken, async (req, res) => {
  try {
    const { severity, status } = req.query;
    let alerts = await query('SELECT * FROM alerts ORDER BY id DESC');
    if (severity && severity !== 'ALL') alerts = alerts.filter(a => a.severity === severity);
    if (status && status !== 'ALL') alerts = alerts.filter(a => a.status === status);
    res.json({ success: true, count: alerts.length, data: alerts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/alerts/:id/acknowledge
router.put('/:id/acknowledge', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userName = req.user.name || req.user.email;
    const result = await query('UPDATE alerts SET status = ?, acknowledged_by = ? WHERE id = ?', ['ACKNOWLEDGED', userName, id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Alert not found.' });
    res.json({ success: true, message: 'Alert acknowledged.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/alerts/:id/resolve
router.put('/:id/resolve', verifyToken, async (req, res) => {
  try {
    const result = await query('UPDATE alerts SET status = ? WHERE id = ?', ['RESOLVED', req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Alert not found.' });
    res.json({ success: true, message: 'Alert resolved.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

