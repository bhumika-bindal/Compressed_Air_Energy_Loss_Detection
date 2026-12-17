/**
 * Engineering Loss Calculation Engine for Industrial Compressed-Air Systems.
 * Converts volumetric airflow deviations into electrical energy (kWh),
 * financial expense (INR), and greenhouse gas carbon footprint (kg CO2).
 */

const env = require('../config/env');

/**
 * Calculates physics-based baseline airflow for a given load percentage.
 * @param {number} baselineFlowLpm Reference flow at 100% load (L/min)
 * @param {number} loadPct Production load percentage (0 - 100%)
 * @returns {number} Expected airflow in L/min
 */
function calculateExpectedAirflow(baselineFlowLpm = 380.0, loadPct = 50.0) {
  const baseline = Number(baselineFlowLpm);
  const load = Number(loadPct);
  if (!Number.isFinite(baseline) || baseline <= 0 || !Number.isFinite(load)) {
    throw new TypeError('Baseline airflow must be positive and load must be a finite number.');
  }
  const safeLoad = Math.max(0, Math.min(100, load));
  return Number((baseline * (0.3 + 0.7 * (safeLoad / 100.0))).toFixed(1));
}

/**
 * Computes air loss, energy wastage, financial impact, and carbon emissions.
 * @param {Object} params
 * @param {number} params.actualFlowLpm Measured airflow rate (L/min)
 * @param {number} params.expectedFlowLpm Baseline expected airflow (L/min)
 * @param {number} params.operatingHours Daily operational hours (default: 24h)
 * @param {number} params.sec Specific Energy Consumption in kWh/m3 (default: 0.12)
 * @param {number} params.tariff Electricity tariff in INR/kWh (default: 8.50)
 * @param {number} params.co2Factor Grid emission factor in kg CO2/kWh (default: 0.71)
 */
function calculateLossMetrics({
  actualFlowLpm,
  expectedFlowLpm,
  operatingHours = 24.0,
  sec = env.DEFAULT_COMPRESSOR_SEC,
  tariff = env.DEFAULT_ELECTRICITY_TARIFF,
  co2Factor = env.DEFAULT_CO2_FACTOR
}) {
  const actual = Number(actualFlowLpm);
  const expected = Number(expectedFlowLpm);
  const hours = Number(operatingHours);
  const specificEnergy = Number(sec);
  const electricityTariff = Number(tariff);
  const emissionFactor = Number(co2Factor);
  if (![actual, expected, hours, specificEnergy, electricityTariff, emissionFactor].every(Number.isFinite) ||
      actual < 0 || expected <= 0 || hours < 0 || specificEnergy < 0 || electricityTariff < 0 || emissionFactor < 0) {
    throw new TypeError('Flow, operating hours, SEC, tariff, and emission factor must be finite non-negative values; expected flow must be positive.');
  }
  const wastedFlowLpm = Math.max(0, actual - expected);
  const excessPct = Number(((wastedFlowLpm / expected) * 100).toFixed(1));

  // Volumetric conversion: 1 m3 = 1,000 Liters -> m3/hour = (L/min * 60) / 1000
  const wastedM3PerHour = (wastedFlowLpm * 60.0) / 1000.0;

  // Energy Loss: kWh = m3/hr * SEC (kWh/m3) * hours
  const hourlyEnergyLossKwh = wastedM3PerHour * specificEnergy;
  const dailyEnergyLossKwh = Number((hourlyEnergyLossKwh * hours).toFixed(2));
  const weeklyEnergyLossKwh = Number((dailyEnergyLossKwh * 7).toFixed(2));
  const monthlyEnergyLossKwh = Number((dailyEnergyLossKwh * 30).toFixed(2));
  const annualEnergyLossKwh = Number((dailyEnergyLossKwh * 365).toFixed(2));

  // Financial Loss: Cost = kWh * Tariff
  const dailyCostInr = Number((dailyEnergyLossKwh * electricityTariff).toFixed(2));
  const weeklyCostInr = Number((weeklyEnergyLossKwh * electricityTariff).toFixed(2));
  const monthlyCostInr = Number((monthlyEnergyLossKwh * electricityTariff).toFixed(2));
  const annualCostInr = Number((annualEnergyLossKwh * electricityTariff).toFixed(2));

  // Environmental Impact: Carbon Emissions (kg CO2)
  const dailyCo2Kg = Number((dailyEnergyLossKwh * emissionFactor).toFixed(2));
  const monthlyCo2Kg = Number((monthlyEnergyLossKwh * emissionFactor).toFixed(2));
  const annualCo2Kg = Number((annualEnergyLossKwh * emissionFactor).toFixed(2));

  return {
    actualFlowLpm: actual,
    expectedFlowLpm: expected,
    wastedFlowLpm: Number(wastedFlowLpm.toFixed(1)),
    excessPercentage: excessPct,
    wastedM3PerHour: Number(wastedM3PerHour.toFixed(2)),
    energyLoss: {
      hourlyKwh: Number(hourlyEnergyLossKwh.toFixed(3)),
      dailyKwh: dailyEnergyLossKwh,
      weeklyKwh: weeklyEnergyLossKwh,
      monthlyKwh: monthlyEnergyLossKwh,
      annualKwh: annualEnergyLossKwh
    },
    financialLoss: {
      dailyInr: dailyCostInr,
      weeklyInr: weeklyCostInr,
      monthlyInr: monthlyCostInr,
      annualInr: annualCostInr,
      configuredTariff: electricityTariff
    },
    environmentalImpact: {
      dailyCo2Kg,
      monthlyCo2Kg,
      annualCo2Kg,
      co2Factor: emissionFactor
    }
  };
}

/**
 * Calculates Return on Investment (ROI) and Payback Period for leak repairs.
 * @param {number} estimatedRepairCostInr Cost of parts and labor in INR
 * @param {number} dailySavingsInr Daily cost of wasted air in INR
 * @returns {Object} ROI metrics
 */
function calculateRepairRoi(estimatedRepairCostInr, dailySavingsInr) {
  const cost = Math.max(100, Number(estimatedRepairCostInr) || 100);
  const dailySavings = Math.max(1, Number(dailySavingsInr) || 1);
  const paybackDays = Number((cost / dailySavings).toFixed(1));
  const annualSavings = dailySavings * 365;
  const netAnnualGain = Number((annualSavings - cost).toFixed(2));
  const roiPct = Number(((netAnnualGain / cost) * 100).toFixed(0));

  return {
    estimatedRepairCostInr: cost,
    dailySavingsInr: dailySavings,
    monthlySavingsInr: Number((dailySavings * 30).toFixed(2)),
    annualSavingsInr: Number(annualSavings.toFixed(2)),
    paybackDays,
    roiPercentage: roiPct
  };
}

module.exports = {
  calculateExpectedAirflow,
  calculateLossMetrics,
  calculateRepairRoi
};

