const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/reports/summary
router.get('/summary', verifyToken, async (req, res) => {
  try {
    const compressors = await query('SELECT * FROM compressors');
    const zones = await query('SELECT * FROM monitoring_zones');
    const energyRecords = await query('SELECT * FROM energy_loss_records ORDER BY id DESC');
    const recs = await query('SELECT * FROM maintenance_recommendations ORDER BY maintenance_priority ASC');
    const alerts = await query('SELECT * FROM alerts ORDER BY id DESC');

    const totalEnergy = energyRecords.reduce((s, r) => s + Number(r.energy_wasted_kwh || 0), 0);
    const totalCost = energyRecords.reduce((s, r) => s + Number(r.cost_wasted_inr || 0), 0);
    const totalCo2 = energyRecords.reduce((s, r) => s + Number(r.co2_kg || 0), 0);

    const summary = {
      generatedAt: new Date().toISOString(),
      compressors: { total: compressors.length, running: compressors.filter(c => c.status === 'RUNNING').length },
      zones: { total: zones.length, critical: zones.filter(z => z.status === 'CRITICAL').length, warning: zones.filter(z => z.status === 'WARNING').length, healthy: zones.filter(z => z.status === 'HEALTHY').length },
      energyLoss: { totalKwh: Number(totalEnergy.toFixed(2)), estimatedMonthlyKwh: Number((totalEnergy * 4).toFixed(2)) },
      financialLoss: { totalInr: Number(totalCost.toFixed(2)), estimatedMonthlyInr: Number((totalCost * 4).toFixed(2)) },
      environmental: { totalCo2Kg: Number(totalCo2.toFixed(2)) },
      activeRecommendations: recs.filter(r => r.status === 'PENDING').length,
      totalAlerts: alerts.length,
      unresolvedAlerts: alerts.filter(a => a.status !== 'RESOLVED').length
    };

    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/reports/export?type=energy&format=csv
router.get('/export', verifyToken, async (req, res) => {
  try {
    const { type = 'energy', format = 'csv' } = req.query;
    if (!['energy', 'alerts', 'recommendations', 'compressors'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Unsupported report type.' });
    }
    if (!['csv', 'json'].includes(format)) {
      return res.status(400).json({ success: false, message: 'Format must be csv or json.' });
    }
    let rows = [];
    let filename = 'report';

    if (type === 'energy') {
      rows = await query('SELECT * FROM energy_loss_records ORDER BY id DESC');
      filename = 'energy_loss_report';
    } else if (type === 'alerts') {
      rows = await query('SELECT * FROM alerts ORDER BY id DESC');
      filename = 'alerts_report';
    } else if (type === 'recommendations') {
      rows = await query('SELECT * FROM maintenance_recommendations ORDER BY maintenance_priority ASC');
      filename = 'maintenance_recommendations';
    } else if (type === 'compressors') {
      rows = await query('SELECT * FROM compressors ORDER BY id ASC');
      filename = 'compressors_report';
    }

    if (format === 'csv') {
      if (!rows.length) return res.status(404).json({ success: false, message: 'No data found for export.' });
      const headers = Object.keys(rows[0]).join(',');
      const csvRows = rows.map(r => Object.values(r).map(value => {
        const cell = value == null ? '' : String(value);
        const safeCell = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
        return `"${safeCell.replace(/"/g, '""')}"`;
      }).join(','));
      const csv = [headers, ...csvRows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
      return res.send(csv);
    }

    // JSON export
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

