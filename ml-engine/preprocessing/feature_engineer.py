"""
Feature Engineering module for Compressed Air Anomaly and Leak Detection.
Computes multi-variable domain-specific ratios and baseline deviations.
"""
import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    'pressure_bar',
    'airflow_lpm',
    'power_kw',
    'temperature_c',
    'production_load_pct',
    'flow_per_load_ratio',
    'pressure_drop_pct',
    'flow_excess_pct',
    'power_per_flow_ratio'
]

def extract_features(df: pd.DataFrame, baseline_flow_lpm: float = 380.0, baseline_pressure_bar: float = 6.8) -> pd.DataFrame:
    """
    Given raw telemetry columns, compute domain-specific thermodynamic and operational indicators.
    """
    df = df.copy()

    # Ensure required base columns exist
    for col in ['pressure_bar', 'airflow_lpm', 'power_kw', 'temperature_c', 'production_load_pct']:
        if col not in df.columns:
            raise ValueError(f"Missing mandatory telemetry column: {col}")

    # Clip production load to prevent division by zero
    safe_load = np.maximum(df['production_load_pct'], 5.0)

    # 1. Flow-to-load ratio: Normal production has steady flow per unit load
    # Elevated ratio indicates leak or waste
    df['flow_per_load_ratio'] = df['airflow_lpm'] / safe_load

    # 2. Pressure drop percentage from expected baseline
    df['pressure_drop_pct'] = np.maximum(0.0, (baseline_pressure_bar - df['pressure_bar']) / baseline_pressure_bar * 100.0)

    # 3. Expected airflow based on production load
    # Assumes baseline_flow is reference flow at 100% load, with 30% minimum demand
    expected_flow = baseline_flow_lpm * (0.3 + 0.7 * (df['production_load_pct'] / 100.0))
    df['expected_airflow_lpm'] = expected_flow
    df['flow_excess_pct'] = ((df['airflow_lpm'] - expected_flow) / expected_flow) * 100.0

    # 4. Power per flow ratio (Specific power consumed per unit air produced)
    safe_flow = np.maximum(df['airflow_lpm'], 10.0)
    df['power_per_flow_ratio'] = (df['power_kw'] * 1000.0) / safe_flow

    return df[FEATURE_COLUMNS]

