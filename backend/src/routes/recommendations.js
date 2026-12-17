const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/recommendations?status=PENDING&priority=1
router.get('/', verifyToken, async (req, res) => {
  try {
    const { status, priority } = req.query;
    let recs = await query('SELECT * FROM maintenance_recommendations ORDER BY maintenance_priority ASC');
    if (status && status !== 'ALL') recs = recs.filter(r => r.status === status);
    if (priority) recs = recs.filter(r => r.maintenance_priority <= Number(priority));
    res.json({ success: true, count: recs.length, data: recs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/recommendations/:id  — update status
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { status } = req.body;
    await query('UPDATE maintenance_recommendations SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Recommendation status updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

