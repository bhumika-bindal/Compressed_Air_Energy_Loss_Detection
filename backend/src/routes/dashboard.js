const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const simulationService = require('../services/simulationService');

// GET /api/dashboard  — all KPIs needed for the overview dashboard
router.get('/', verifyToken, async (req, res) => {
  try {
    const compressors = await query('SELECT * FROM compressors');
    const zones = await query('SELECT * FROM monitoring_zones');
    const alerts = await query('SELECT * FROM alerts');
    const recs = await query('SELECT * FROM maintenance_recommendations');
    const energyRecords = await query('SELECT * FROM energy_loss_records ORDER BY id DESC');

    const totalCompressors = compressors.length;
    const activeCompressors = compressors.filter(c => c.status === 'RUNNING').length;
    const totalZones = zones.length;
    const healthyZones = zones.filter(z => z.status === 'HEALTHY').length;
    const warningZones = zones.filter(z => z.status === 'WARNING').length;
    const criticalZones = zones.filter(z => z.status === 'CRITICAL').length;
    const unreadAlerts = alerts.filter(a => a.status === 'UNREAD').length;
    const criticalAlerts = alerts.filter(a => a.severity === 'CRITICAL' && a.status !== 'RESOLVED').length;

    // Energy & Financial aggregates from the last 7 records
    const recentRecords = energyRecords.slice(0, 70);
    const totalEnergyWastedKwh = recentRecords.reduce((s, r) => s + Number(r.energy_wasted_kwh || 0), 0);
    const totalCostInr = recentRecords.reduce((s, r) => s + Number(r.cost_wasted_inr || 0), 0);
    const totalCo2Kg = recentRecords.reduce((s, r) => s + Number(r.co2_kg || 0), 0);
    const totalWastedFlowLpm = recentRecords.reduce((s, r) => s + Number(r.wasted_flow_lpm || 0), 0);

    // System efficiency (derived from zones)
    const systemEfficiency = Number(((healthyZones / Math.max(1, totalZones)) * 100).toFixed(1));

    // Get live telemetry for real-time snapshot
    const liveData = simulationService.getLiveTelemetry();

    // 7-day trend for charts
    const trendDays = 7;
    const trend = [];
    const now = new Date();
    for (let i = trendDays - 1; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      const label = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      const dayRecords = energyRecords.filter(r => {
        const rd = r.date ? r.date.toString().slice(0, 10) : r.created_at?.toString().slice(0, 10);
        const target = d.toISOString().slice(0, 10);
        return rd === target;
      });
      const dayKwh = dayRecords.reduce((s, r) => s + Number(r.energy_wasted_kwh || 0), 0);
      const dayCost = dayRecords.reduce((s, r) => s + Number(r.cost_wasted_inr || 0), 0);
      const dayWaste = dayRecords.reduce((s, r) => s + Number(r.wasted_flow_lpm || 0), 0);
      trend.push({ date: label, energyKwh: Number(dayKwh.toFixed(1)), costInr: Number(dayCost.toFixed(2)), wasteFlowLpm: Number(dayWaste.toFixed(1)) });
    }

    // Top 5 highest loss zones
    const zoneFinancials = {};
    for (const r of energyRecords) {
      if (!zoneFinancials[r.zone_id]) zoneFinancials[r.zone_id] = 0;
      zoneFinancials[r.zone_id] += Number(r.cost_wasted_inr || 0);
    }
    const topZones = zones
      .map(z => ({ ...z, totalLossInr: Number((zoneFinancials[z.id] || 0).toFixed(2)) }))
      .sort((a, b) => b.totalLossInr - a.totalLossInr)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        kpis: {
          totalCompressors,
          activeCompressors,
          totalZones,
          healthyZones,
          warningZones,
          criticalZones,
          systemEfficiency,
          unreadAlerts,
          criticalAlerts,
          totalEnergyWastedKwh: Number(totalEnergyWastedKwh.toFixed(2)),
          dailyEnergyWastedKwh: Number((totalEnergyWastedKwh / Math.max(1, trendDays)).toFixed(2)),
          monthlyFinancialLossInr: Number((totalCostInr * 30 / Math.max(1, trendDays)).toFixed(2)),
          totalCo2Kg: Number(totalCo2Kg.toFixed(2)),
          totalLeakRateLpm: Number((totalWastedFlowLpm / Math.max(1, recentRecords.length)).toFixed(1))
        },
        trend,
        topZones,
        recentAlerts: alerts.slice(0, 5),
        simulationStatus: simulationService.getStatus(),
        liveReadingsCount: (liveData.readings || []).length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

