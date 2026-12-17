const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { query } = require('../config/database');
const { calculateLossMetrics, calculateExpectedAirflow } = require('../utils/lossCalculator');
const simulationService = require('../services/simulationService');

// GET /api/analytics/energy-loss
router.get('/energy-loss', verifyToken, async (req, res) => {
  try {
    const { zoneId, days = 7 } = req.query;
    let records = zoneId
      ? await query('SELECT * FROM energy_loss_records WHERE zone_id = ? ORDER BY id DESC', [zoneId])
      : await query('SELECT * FROM energy_loss_records ORDER BY id DESC');

    records = records.slice(0, Number(days) * 10);

    const totalDailyKwh = records.reduce((s, r) => s + Number(r.energy_wasted_kwh || 0), 0);
    const totalDailyCost = records.reduce((s, r) => s + Number(r.cost_wasted_inr || 0), 0);
    const totalCo2 = records.reduce((s, r) => s + Number(r.co2_kg || 0), 0);

    res.json({
      success: true,
      summary: {
        totalEnergyWastedKwh: Number(totalDailyKwh.toFixed(2)),
        totalCostInr: Number(totalDailyCost.toFixed(2)),
        totalCo2Kg: Number(totalCo2.toFixed(2)),
        recordCount: records.length
      },
      data: records
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/analytics/financial-loss
router.get('/financial-loss', verifyToken, async (req, res) => {
  try {
    const records = await query('SELECT * FROM energy_loss_records ORDER BY id DESC');
    const zones = await query('SELECT id, name, code FROM monitoring_zones');

    // Zone-wise aggregation
    const zoneMap = {};
    for (const r of records) {
      if (!zoneMap[r.zone_id]) {
        const zone = zones.find(z => z.id === r.zone_id) || { name: 'Unknown', code: '-' };
        zoneMap[r.zone_id] = { zone_id: r.zone_id, zone_name: zone.name, zone_code: zone.code, totalCostInr: 0, totalKwh: 0, totalCo2: 0 };
      }
      zoneMap[r.zone_id].totalCostInr += Number(r.cost_wasted_inr || 0);
      zoneMap[r.zone_id].totalKwh += Number(r.energy_wasted_kwh || 0);
      zoneMap[r.zone_id].totalCo2 += Number(r.co2_kg || 0);
    }

    const zoneSummary = Object.values(zoneMap).map(z => ({
      ...z,
      totalCostInr: Number(z.totalCostInr.toFixed(2)),
      totalKwh: Number(z.totalKwh.toFixed(2)),
      totalCo2: Number(z.totalCo2.toFixed(2)),
      monthlyCostInr: Number((z.totalCostInr * 30 / Math.max(records.length, 1)).toFixed(2))
    }));

    const grandTotal = zoneSummary.reduce((s, z) => s + z.totalCostInr, 0);

    res.json({
      success: true,
      grandTotalInr: Number(grandTotal.toFixed(2)),
      zoneSummary,
      data: records
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/analytics/air-loss
router.get('/air-loss', verifyToken, async (req, res) => {
  try {
    // Pull from live simulation cache + historical records
    const liveData = simulationService.getLiveTelemetry();
    const liveReadings = liveData.readings || [];
    const liveDetections = liveData.detections || [];

    const zoneSnapshots = liveReadings.map((r, idx) => {
      const det = liveDetections.find(d => d.zone_id === r.zone_id) || {};
      return {
        zone_id: r.zone_id,
        zone_name: r.zone_name,
        zone_code: r.zone_code,
        actual_flow_lpm: r.airflow_lpm,
        expected_flow_lpm: det.expected_airflow_lpm || calculateExpectedAirflow(380, r.production_load_pct),
        wasted_flow_lpm: det.estimated_lost_airflow_lpm || 0,
        excess_pct: det.excess_percentage || 0,
        severity: det.severity || 'NORMAL',
        pressure_bar: r.pressure_bar
      };
    });

    const historical = await query('SELECT * FROM energy_loss_records ORDER BY id DESC');
    res.json({ success: true, live: zoneSnapshots, historical: historical.slice(0, 50) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

