/**
 * AI & Rule-Based Industrial Maintenance Recommendation Engine.
 * Generates actionable work orders, estimated repair expenses,
 * priority triage (P1-P4), and financial payback horizons.
 */

function generateRecommendation({
  zone,
  detection,
  lossMetrics
}) {
  const zoneName = zone ? zone.name : 'Unknown Zone';
  const zoneCode = zone ? zone.code : 'ZONE-XX';
  const severity = detection.severity || 'MODERATE';
  const monthlyLoss = lossMetrics.financialLoss.monthlyInr;
  const excessPct = detection.excess_percentage || 0;
  const pressureDrop = detection.pressure_drop_bar || 0;

  let issueTitle = '';
  let probableCause = '';
  let recommendedAction = '';
  let maintenancePriority = 3;
  let estimatedRepairCost = 2000.0;

  if (severity === 'CRITICAL' || excessPct > 50.0) {
    maintenancePriority = 1; // P1 Urgent
    estimatedRepairCost = 1850.0;
    issueTitle = `Critical Pneumatic Pipeline Leak in ${zoneCode} (${zoneName})`;
    probableCause = `Sudden airflow spike (+${excessPct}%) accompanied by severe line pressure drop (-${pressureDrop} bar). Typical of cracked airline fitting, blown push-in elbow, or hose severance caused by cyclic mechanical vibration.`;
    recommendedAction = `1. Immediately isolate secondary isolation valve on ${zoneCode} feeder branch.\n2. Acoustic ultrasonic sweep to pinpoint leak orifice.\n3. Replace fractured push-fit connector or burst polyurethane hose (12mm/16mm).\n4. Inspect pipeline support clamps to prevent vibration fatigue.\n5. Verify post-repair pressure return to ${zone.normal_operating_pressure_bar || 6.8} bar.`;
  } else if (severity === 'MODERATE' || excessPct > 25.0) {
    maintenancePriority = 2; // P2 High
    estimatedRepairCost = 3200.0;
    issueTitle = `Elevated Air Consumption & Valve Seepage in ${zoneCode}`;
    probableCause = `Continuous airflow of ${detection.actual_airflow_lpm} L/min during stable production. Likely caused by degraded solenoid valve spool seals, weeping FRL drain valve, or worn cylinder piston rod seals.`;
    recommendedAction = `1. Perform acoustic leak test on solenoid manifold and pneumatic cylinders.\n2. Disassemble and rebuild valve spool using Viton seal kit.\n3. Clean internal spool bore of particulate contaminations.\n4. Confirm zero blow-by from exhaust ports when cylinder is held in stationary position.`;
  } else if (severity === 'WARNING' || pressureDrop > 0.8) {
    maintenancePriority = 2; // P2 High
    estimatedRepairCost = 2500.0;
    issueTitle = `Air Pressure Restriction / Flow Choking in ${zoneCode}`;
    probableCause = `Secondary line pressure collapsed to ${detection.pressure_bar} bar despite moderate air demand. Suspected clogged coalescing filter element or fatigued regulator diaphragm.`;
    recommendedAction = `1. Check differential pressure gauge across Filter Regulator Lubricator (FRL) unit.\n2. Replace clogged 5-micron filter cartridge.\n3. Clean bowl and service auto-drain float.\n4. Recalibrate downstream regulator to ${zone.normal_operating_pressure_bar || 6.8} bar.`;
  } else {
    maintenancePriority = 3; // P3 Medium
    estimatedRepairCost = 1200.0;
    issueTitle = `Minor Joint Seepage in ${zoneCode}`;
    probableCause = `Marginal airflow excess (+${excessPct}%). Minor joint thread loosening or O-ring micro-fractures in quick disconnect couplers.`;
    recommendedAction = `1. Inspect pneumatic quick-couplers and threaded joints with soap bubble solution or ultrasonic wand.\n2. Tighten loose fittings and re-apply PTFE thread sealant.\n3. Monitor flow rate on next shift.`;
  }

  // Payback days
  const dailyLoss = lossMetrics.financialLoss.dailyInr || (monthlyLoss / 30);
  const paybackDays = Number((estimatedRepairCost / Math.max(10, dailyLoss)).toFixed(1));

  return {
    zone_id: zone ? zone.id : null,
    compressor_id: zone ? zone.compressor_id : null,
    issue_title: issueTitle,
    probable_cause: probableCause,
    recommended_action: recommendedAction,
    severity,
    maintenance_priority: maintenancePriority,
    estimated_monthly_loss_inr: monthlyLoss,
    estimated_repair_cost_inr: estimatedRepairCost,
    roi_payback_days: paybackDays,
    status: 'PENDING'
  };
}

module.exports = {
  generateRecommendation
};

