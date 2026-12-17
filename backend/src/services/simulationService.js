/**
 * Industrial IoT Sensor Simulator & Telemetry Dispatcher.
 * Generates thermodynamic time-series data for compressors and monitoring zones,
 * feeds data into the AI ML Engine, computes energy loss, and creates alerts.
 */

const { query } = require('../config/database');
const env = require('../config/env');
const mlService = require('./mlService');
const { calculateExpectedAirflow, calculateLossMetrics } = require('../utils/lossCalculator');
const { generateRecommendation } = require('../utils/recommendationEngine');

class SimulationService {
  constructor() {
    this.isRunning = false;
    this.intervalId = null;
    this.intervalMs = env.SIMULATION_INTERVAL_MS;
    this.currentScenario = 'normal'; // 'normal', 'zone03_sudden_leak', 'zone07_gradual_decay', 'off_shift_idle'
    this.latestReadings = {}; // zoneId -> reading object
    this.latestDetections = {}; // zoneId -> detection object
    this.alertCooldowns = {}; // `${zoneId}_${severity}` -> timestamp
    this.stepCounter = 0;
  }

  async start() {
    if (this.isRunning) return { status: 'ALREADY_RUNNING', intervalMs: this.intervalMs };
    this.isRunning = true;
    console.log('🚀 [Simulator] Industrial IoT Sensor Telemetry simulation started.');

    this.intervalId = setInterval(async () => {
      try {
        await this.tick();
      } catch (err) {
        console.error('[Simulator Error]', err.message);
      }
    }, this.intervalMs);

    return { status: 'STARTED', intervalMs: this.intervalMs, scenario: this.currentScenario };
  }

  stop() {
    if (!this.isRunning) return { status: 'NOT_RUNNING' };
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.isRunning = false;
    console.log('🛑 [Simulator] Industrial IoT Sensor Telemetry simulation paused.');
    return { status: 'STOPPED' };
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      intervalMs: this.intervalMs,
      currentScenario: this.currentScenario,
      totalCycles: this.stepCounter,
      monitoredZones: Object.keys(this.latestReadings).length
    };
  }

  async triggerScenario(scenarioName) {
    const validScenarios = ['normal', 'zone03_sudden_leak', 'zone07_gradual_decay', 'off_shift_idle'];
    if (!validScenarios.includes(scenarioName)) {
      throw new Error(`Invalid scenario. Supported: ${validScenarios.join(', ')}`);
    }

    this.currentScenario = scenarioName;
    console.log(`⚡ [Simulator] Triggered Industrial Scenario: ${scenarioName}`);

    // If simulator is not running, run a single immediate step so UI gets live response immediately
    await this.tick();

    return {
      success: true,
      scenario: scenarioName,
      message: `Scenario '${scenarioName}' activated in simulation engine.`
    };
  }

  async tick() {
    this.stepCounter++;

    // Fetch active zones and compressors
    const zones = await query('SELECT * FROM monitoring_zones');
    const compressors = await query('SELECT * FROM compressors');
    if (!zones || zones.length === 0) return;

    for (const zone of zones) {
      const comp = compressors.find(c => c.id === zone.compressor_id) || compressors[0] || {};
      const reading = this.generateZoneReading(zone, comp);

      // Analyze reading with AI ML Engine
      const detection = await mlService.analyzeReading(
        reading,
        zone.baseline_flow_lpm || 380.0,
        zone.normal_operating_pressure_bar || 6.8
      );

      // Calculate engineering energy and financial losses
      const lossMetrics = calculateLossMetrics({
        actualFlowLpm: reading.airflow_lpm,
        expectedFlowLpm: detection.expected_airflow_lpm,
        operatingHours: 24,
        sec: comp.specific_energy_sec || 0.12,
        tariff: env.DEFAULT_ELECTRICITY_TARIFF
      });

      // Update zone status based on detection
      let newZoneStatus = 'HEALTHY';
      if (detection.severity === 'CRITICAL') newZoneStatus = 'CRITICAL';
      else if (detection.severity === 'MODERATE' || detection.severity === 'WARNING') newZoneStatus = 'WARNING';

      if (zone.status !== newZoneStatus) {
        zone.status = newZoneStatus;
        await query('UPDATE monitoring_zones SET status = ? WHERE id = ?', [newZoneStatus, zone.id]);
      }

      // Store in memory for low-latency live polling
      this.latestReadings[zone.id] = {
        ...reading,
        zone_name: zone.name,
        zone_code: zone.code,
        building: zone.building
      };

      this.latestDetections[zone.id] = {
        ...detection,
        loss_metrics: lossMetrics,
        recorded_at: new Date().toISOString()
      };

      // Handle alerts & recommendations if anomaly
      if (detection.is_anomaly && detection.severity !== 'NORMAL') {
        await this.handleAlertAndRecommendation(zone, comp, reading, detection, lossMetrics);
      }
    }
  }

  generateZoneReading(zone, comp) {
    const baseFlow = Number(zone.baseline_flow_lpm) || 380.0;
    const basePressure = Number(zone.normal_operating_pressure_bar) || 6.8;
    const ratedKw = Number(comp.power_rating_kw) || 75.0;

    let load = 40.0 + 35.0 * Math.sin(this.stepCounter * 0.08); // dynamic wave 40-75% load
    load = Math.max(10.0, Math.min(95.0, load));

    let pressure = basePressure + (Math.random() - 0.5) * 0.15;
    let expectedFlow = calculateExpectedAirflow(baseFlow, load);
    let airflow = expectedFlow + (Math.random() - 0.5) * 15.0;
    let power = 22.0 + (airflow / 600.0) * (ratedKw - 22.0);
    let temp = 38.0 + (load / 100.0) * 8.0 + (Math.random() - 0.5) * 1.5;

    // Apply Scenario Injections
    if (this.currentScenario === 'zone03_sudden_leak' && (zone.id === 3 || zone.code === 'ZONE-03')) {
      // Zone 03 Sudden Rupture / Disconnected Fitting
      load = 42.0; // Steady production
      expectedFlow = calculateExpectedAirflow(baseFlow, load);
      airflow = expectedFlow + 310.0 + (Math.random() - 0.5) * 20.0; // +310 L/min leak!
      pressure = basePressure - 1.05 + (Math.random() - 0.5) * 0.12; // Sharp pressure sag to ~5.75 bar
      power = ratedKw * 0.92; // Compressor struggling to maintain line
      temp = 48.5;
    } else if (this.currentScenario === 'zone07_gradual_decay' && (zone.id === 7 || zone.code === 'ZONE-07')) {
      // Zone 07 Valve Wear Seepage
      load = 50.0;
      expectedFlow = calculateExpectedAirflow(baseFlow, load);
      airflow = expectedFlow + 140.0 + (Math.random() - 0.5) * 10.0;
      pressure = basePressure - 0.45;
      power = 38.0;
    } else if (this.currentScenario === 'off_shift_idle' && (zone.id === 1 || zone.code === 'ZONE-01')) {
      // Off-Shift Idle Leak (0% production but continuous air loss)
      load = 0.0;
      expectedFlow = calculateExpectedAirflow(baseFlow, 0); // minimal baseline
      airflow = 185.0 + (Math.random() - 0.5) * 8.0; // continuous idle blow-by
      pressure = basePressure;
      power = 28.0;
    }

    return {
      zone_id: zone.id,
      compressor_id: comp.id || 1,
      pressure_bar: Number(pressure.toFixed(2)),
      airflow_lpm: Number(airflow.toFixed(1)),
      power_kw: Number(power.toFixed(2)),
      temperature_c: Number(temp.toFixed(1)),
      production_load_pct: Number(load.toFixed(1)),
      runtime_hours: 1250.0 + this.stepCounter * 0.1,
      is_simulated: 1,
      recorded_at: new Date().toISOString()
    };
  }

  async handleAlertAndRecommendation(zone, comp, reading, detection, lossMetrics) {
    const cooldownKey = `${zone.id}_${detection.severity}`;
    const now = Date.now();
    const cooldownMs = env.ALERT_COOLDOWN_MINUTES * 60 * 1000;

    // Check cooldown to prevent duplicate alert spamming
    if (this.alertCooldowns[cooldownKey] && (now - this.alertCooldowns[cooldownKey]) < cooldownMs) {
      return;
    }
    this.alertCooldowns[cooldownKey] = now;

    // Insert Alert
    const alertCategory = detection.severity === 'CRITICAL' ? 'CRITICAL_LEAK' : (detection.severity === 'MODERATE' ? 'MODERATE_LEAK' : 'MINOR_LEAK');
    const alertTitle = `${detection.severity} Air Leak Detected in ${zone.code} (${zone.name})`;
    const alertMessage = `${detection.pattern_explanation} Estimated loss: ₹${lossMetrics.financialLoss.dailyInr}/day.`;

    await query(
      'INSERT INTO alerts (zone_id, compressor_id, category, severity, title, message) VALUES (?, ?, ?, ?, ?, ?)',
      [zone.id, comp.id || 1, alertCategory, detection.severity, alertTitle, alertMessage]
    );

    // Generate Maintenance Recommendation
    const rec = generateRecommendation({ zone, detection, lossMetrics });
    await query(
      'INSERT INTO maintenance_recommendations (zone_id, compressor_id, issue_title, probable_cause, recommended_action, severity, maintenance_priority, estimated_monthly_loss_inr, estimated_repair_cost_inr, roi_payback_days) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        rec.zone_id,
        rec.compressor_id,
        rec.issue_title,
        rec.probable_cause,
        rec.recommended_action,
        rec.severity,
        rec.maintenance_priority,
        rec.estimated_monthly_loss_inr,
        rec.estimated_repair_cost_inr,
        rec.roi_payback_days
      ]
    );
  }

  getLiveTelemetry() {
    return {
      timestamp: new Date().toISOString(),
      is_running: this.isRunning,
      scenario: this.currentScenario,
      readings: Object.values(this.latestReadings),
      detections: Object.values(this.latestDetections)
    };
  }
}

module.exports = new SimulationService();

