const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const mlService = require('../src/services/mlService');

const reading = {
  zone_id: 1,
  compressor_id: 1,
  pressure_bar: 6.8,
  airflow_lpm: 250,
  power_kw: 40,
  temperature_c: 40,
  production_load_pct: 50,
  runtime_hours: 100
};

test('Python rule inference is not reported as trained-model inference', async t => {
  const originalPost = axios.post;
  t.after(() => { axios.post = originalPost; });
  axios.post = async () => ({
    data: {
      success: true,
      data: { model_used: 'Physics_Rule_Engine_Fallback', severity: 'NORMAL' }
    }
  });

  const result = await mlService.analyzeReading(reading);
  assert.equal(result.engine, 'rule-fallback');
  assert.equal(result.ml_engine_available, false);
  assert.match(result.fallback_reason, /model artifacts are unavailable/i);
});
