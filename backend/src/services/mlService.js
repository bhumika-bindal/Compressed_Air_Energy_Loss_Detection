const axios = require('axios');
const env = require('../config/env');
const { calculateExpectedAirflow } = require('../utils/lossCalculator');

class MLService {
  constructor() {
    this.baseUrl = env.ML_ENGINE_URL;
    this.timeout = 2500; // ms
  }

  async checkHealth() {
    try {
      const response = await axios.get(`${this.baseUrl}/`, { timeout: 1500 });
      return { online: true, details: response.data };
    } catch (err) {
      return { online: false, error: err.message };
    }
  }

  async analyzeReading(reading, zoneBaselineFlow = 380.0, zoneBaselinePressure = 6.8) {
    let fallbackReason;
    try {
      // Call Python FastAPI microservice
      const payload = {
        zone_id: reading.zone_id || 1,
        compressor_id: reading.compressor_id || 1,
        pressure_bar: Number(reading.pressure_bar),
        airflow_lpm: Number(reading.airflow_lpm),
        power_kw: Number(reading.power_kw),
        temperature_c: Number(reading.temperature_c),
        production_load_pct: Number(reading.production_load_pct),
        runtime_hours: Number(reading.runtime_hours || 1000),
        baseline_flow_lpm: Number(zoneBaselineFlow),
        baseline_pressure_bar: Number(zoneBaselinePressure)
      };

      const response = await axios.post(`${this.baseUrl}/analyze`, payload, { timeout: this.timeout });
      if (response.data && response.data.success) {
        const result = response.data.data;
        const usesTrainedModels = String(result.model_used || '').startsWith('Hybrid_');
        return {
          ...result,
          engine: usesTrainedModels ? 'python-ml' : 'rule-fallback',
          ml_engine_available: usesTrainedModels,
          ...(usesTrainedModels ? {} : {
            fallback_reason: 'Trained model artifacts are unavailable; Python rule-based analysis was used.'
          })
        };
      }
      fallbackReason = 'ML engine returned an unexpected response.';
    } catch (err) {
      fallbackReason = err.code === 'ECONNABORTED'
        ? 'ML engine request timed out.'
        : 'ML engine unavailable; rule-based estimate used.';
    }

    console.warn(`[ML Service] ${fallbackReason}`);
    return {
      ...this.fallbackPhysicsAnalysis(reading, zoneBaselineFlow, zoneBaselinePressure),
      ml_engine_available: false,
      fallback_reason: fallbackReason
    };
  }

  fallbackPhysicsAnalysis(reading, baselineFlow, baselinePressure) {
    const p = Number(reading.pressure_bar);
    const q = Number(reading.airflow_lpm);
    const kw = Number(reading.power_kw);
    const load = Number(reading.production_load_pct);

    const expectedQ = calculateExpectedAirflow(baselineFlow, load);
    const excessQ = Math.max(0, q - expectedQ);
    const excessPct = Number(((excessQ / Math.max(1, expectedQ)) * 100).toFixed(1));
    const pressureDrop = Math.max(0, baselinePressure - p);

    let isAnomaly = false;
    let anomalyScore = 0.12;
    let leakProb = 0.05;
    let severity = 'NORMAL';
    let predictedClass = 'Normal';
    let explanation = `Normal operation: Flow is ${q.toFixed(1)} L/min at ${p.toFixed(2)} bar.`;

    if (excessPct > 60.0 || (pressureDrop > 0.8 && excessQ > 150)) {
      isAnomaly = true;
      anomalyScore = 0.88;
      leakProb = 0.95;
      severity = 'CRITICAL';
      predictedClass = 'Critical_Leak';
      explanation = `Critical Leakage: Airflow is +${excessPct}% above expected baseline (${expectedQ} L/min). Line pressure dropped to ${p.toFixed(2)} bar.`;
    } else if (excessPct > 30.0 || pressureDrop > 0.4) {
      isAnomaly = true;
      anomalyScore = 0.62;
      leakProb = 0.70;
      severity = 'MODERATE';
      predictedClass = 'Moderate_Leak';
      explanation = `Moderate Leakage: Airflow excess of ${excessQ.toFixed(1)} L/min (+${excessPct}%) observed while load is steady.`;
    } else if (excessPct > 15.0) {
      isAnomaly = true;
      anomalyScore = 0.38;
      leakProb = 0.35;
      severity = 'MINOR';
      predictedClass = 'Minor_Leak';
      explanation = `Minor Leakage: Flow exceeds baseline by ${excessPct}%. Check line fittings during next shift.`;
    }

    return {
      is_anomaly: isAnomaly,
      anomaly_score: anomalyScore,
      leak_probability: leakProb,
      predicted_class: predictedClass,
      severity,
      expected_airflow_lpm: expectedQ,
      actual_airflow_lpm: q,
      estimated_lost_airflow_lpm: Number(excessQ.toFixed(1)),
      excess_percentage: excessPct,
      pressure_bar: p,
      pressure_drop_bar: Number(pressureDrop.toFixed(2)),
      power_kw: kw,
      pattern_explanation: explanation,
      model_used: 'Physics_Rule_Engine_Fallback',
      engine: 'rule-fallback'
    };
  }

  async getMetrics() {
    const response = await axios.get(`${this.baseUrl}/metrics`, { timeout: 3000 });
    if (!response.data || !response.data.success || !response.data.metrics) {
      throw new Error('ML engine returned no evaluation metrics.');
    }
    return response.data.metrics;
  }
}

module.exports = new MLService();

