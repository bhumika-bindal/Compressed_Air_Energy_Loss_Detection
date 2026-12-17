"""
Synthetic Dataset Generator for Industrial Compressed-Air Systems.
Simulates thermodynamic relationships, leak physics, pressure drops,
and compressor electrical power curves across operational shifts.
"""
import numpy as np
import pandas as pd
from typing import Tuple

def generate_compressed_air_dataset(num_samples: int = 6000, random_seed: int = 42) -> pd.DataFrame:
    """
    Generates a realistic multi-class time-series industrial dataset.
    Labels:
      0: Normal
      1: Minor Leak (pinhole, fitting seep)
      2: Moderate Leak (valve gasket, ruptured hose)
      3: Critical Leak (pipe fracture, disconnected coupling)
      4: Pressure Regulator / Filter Fault
    """
    np.random.seed(random_seed)

    # 1. Operational Shifts:
    # 60% standard production (load 50-100%)
    # 25% low/ramp-up production (load 20-50%)
    # 15% idle/off-shift (load 0-10%)
    shift_selector = np.random.rand(num_samples)
    load = np.zeros(num_samples)

    for i in range(num_samples):
        if shift_selector[i] < 0.60:
            load[i] = np.random.uniform(50.0, 95.0)
        elif shift_selector[i] < 0.85:
            load[i] = np.random.uniform(20.0, 50.0)
        else:
            load[i] = np.random.uniform(0.0, 15.0)

    # Base design parameters
    baseline_flow = 380.0 # L/min reference flow at 100% load
    nominal_pressure = 6.80 # bar
    nominal_power_base = 25.0 # kW idle power
    rated_kw = 75.0

    # 2. Assign conditions:
    # 72% Normal, 12% Minor, 8% Moderate, 5% Critical, 3% Fault
    condition_roll = np.random.rand(num_samples)
    labels = np.zeros(num_samples, dtype=int)
    label_names = []

    pressure = np.zeros(num_samples)
    airflow = np.zeros(num_samples)
    power = np.zeros(num_samples)
    temperature = np.zeros(num_samples)
    runtime = np.sort(np.random.uniform(100.0, 8500.0, num_samples))

    for i in range(num_samples):
        # Normal process variation
        expected_q = baseline_flow * (0.3 + 0.7 * (load[i] / 100.0))
        noise_q = np.random.normal(0, 12.0)
        noise_p = np.random.normal(0, 0.08)
        noise_temp = np.random.normal(0, 1.5)

        roll = condition_roll[i]

        if roll < 0.72:
            # Class 0: Normal
            labels[i] = 0
            label_names.append("Normal")
            airflow[i] = max(10.0, expected_q + noise_q)
            pressure[i] = max(5.5, nominal_pressure + noise_p - (0.002 * (load[i] - 50.0)))
            # Power scales with load and flow
            power[i] = nominal_power_base + (airflow[i] / 600.0) * (rated_kw - nominal_power_base) + np.random.normal(0, 1.0)
            temperature[i] = 38.0 + (load[i] / 100.0) * 8.0 + noise_temp

        elif roll < 0.84:
            # Class 1: Minor Leak (15% to 30% air waste)
            labels[i] = 1
            label_names.append("Minor_Leak")
            leak_q = np.random.uniform(60.0, 120.0)
            airflow[i] = expected_q + leak_q + noise_q
            pressure[i] = nominal_pressure - np.random.uniform(0.15, 0.35) + noise_p
            power[i] = nominal_power_base + (airflow[i] / 600.0) * (rated_kw - nominal_power_base) + np.random.normal(1.2, 0.8)
            temperature[i] = 40.0 + (load[i] / 100.0) * 8.5 + noise_temp

        elif roll < 0.92:
            # Class 2: Moderate Leak (35% to 65% air waste)
            labels[i] = 2
            label_names.append("Moderate_Leak")
            leak_q = np.random.uniform(150.0, 260.0)
            airflow[i] = expected_q + leak_q + noise_q
            pressure[i] = nominal_pressure - np.random.uniform(0.50, 0.95) + noise_p
            power[i] = min(rated_kw * 1.05, nominal_power_base + (airflow[i] / 560.0) * (rated_kw - nominal_power_base) + np.random.normal(2.5, 1.0))
            temperature[i] = 43.0 + (load[i] / 100.0) * 10.0 + noise_temp

        elif roll < 0.97:
            # Class 3: Critical Leak (70% to 140% air waste, severe pressure sag)
            labels[i] = 3
            label_names.append("Critical_Leak")
            leak_q = np.random.uniform(300.0, 520.0)
            airflow[i] = expected_q + leak_q + noise_q
            pressure[i] = max(4.2, nominal_pressure - np.random.uniform(1.20, 2.20) + noise_p)
            power[i] = min(rated_kw * 1.10, rated_kw * 0.95 + np.random.normal(2.0, 1.0)) # Compressor pegged at high load
            temperature[i] = 48.0 + (load[i] / 100.0) * 12.0 + noise_temp

        else:
            # Class 4: Regulator / Filter Restriction
            labels[i] = 4
            label_names.append("Regulator_Fault")
            airflow[i] = max(10.0, expected_q * 0.80 + noise_q) # Choked flow
            pressure[i] = max(3.8, nominal_pressure - np.random.uniform(1.5, 2.8) + noise_p)
            power[i] = nominal_power_base + (expected_q / 550.0) * (rated_kw - nominal_power_base) + np.random.uniform(2.0, 5.0)
            temperature[i] = 44.0 + noise_temp

    # Construct DataFrame
    df = pd.DataFrame({
        'pressure_bar': np.round(pressure, 2),
        'airflow_lpm': np.round(airflow, 1),
        'power_kw': np.round(power, 2),
        'temperature_c': np.round(temperature, 1),
        'production_load_pct': np.round(load, 1),
        'runtime_hours': np.round(runtime, 1),
        'label': labels,
        'label_name': label_names,
        'is_anomaly': (labels > 0).astype(int)
    })

    return df

if __name__ == '__main__':
    data = generate_compressed_air_dataset(1000)
    print("Dataset generated successfully. Sample counts:")
    print(data['label_name'].value_counts())

