const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateExpectedAirflow, calculateLossMetrics } = require('../src/utils/lossCalculator');

test('expected airflow follows the documented reference-load formula', () => {
  assert.equal(calculateExpectedAirflow(380, 0), 114);
  assert.equal(calculateExpectedAirflow(380, 100), 380);
});

test('loss estimate converts flow to energy, tariff cost, and emissions consistently', () => {
  const result = calculateLossMetrics({
    actualFlowLpm: 347,
    expectedFlowLpm: 247,
    operatingHours: 24,
    sec: 0.12,
    tariff: 8.5,
    co2Factor: 0.71
  });

  assert.equal(result.wastedFlowLpm, 100);
  assert.equal(result.wastedM3PerHour, 6);
  assert.equal(result.energyLoss.hourlyKwh, 0.72);
  assert.equal(result.energyLoss.dailyKwh, 17.28);
  assert.equal(result.financialLoss.dailyInr, 146.88);
  assert.equal(result.environmentalImpact.dailyCo2Kg, 12.27);
});

test('invalid measurement inputs are surfaced instead of becoming estimates', () => {
  assert.throws(() => calculateExpectedAirflow(Number.NaN, 50), TypeError);
  assert.throws(() => calculateLossMetrics({
    actualFlowLpm: 100,
    expectedFlowLpm: 0,
    operatingHours: 24,
    sec: 0.12,
    tariff: 8.5,
    co2Factor: 0.71
  }), TypeError);
});
