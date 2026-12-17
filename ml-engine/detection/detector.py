"""
Inference Detection Engine for Compressed-Air Leaks and Faults.
Combines:
  1. Isolation Forest Unsupervised Anomaly Scoring
  2. Random Forest Supervised Probabilities
  3. Rule-Based Physics Validation & Explainability
"""
import os
import sys
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, List

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.abspath(os.path.join(CURRENT_DIR, '..'))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from preprocessing.feature_engineer import extract_features, FEATURE_COLUMNS

class AirLeakDetector:
    def __init__(self, models_dir: str = None):
        if models_dir is None:
            models_dir = os.path.join(BASE_DIR, 'models')
        self.models_dir = models_dir

        self.iso_forest = None
        self.scaler = None
        self.rf_classifier = None
        self.load_models()

    def load_models(self):
        iso_path = os.path.join(self.models_dir, 'isolation_forest.joblib')
        scaler_path = os.path.join(self.models_dir, 'scaler.joblib')
        rf_path = os.path.join(self.models_dir, 'leak_classifier.joblib')

        if os.path.exists(iso_path) and os.path.exists(scaler_path) and os.path.exists(rf_path):
            self.iso_forest = joblib.load(iso_path)
            self.scaler = joblib.load(scaler_path)
            self.rf_classifier = joblib.load(rf_path)
            print("Loaded trained AI models successfully.")
        else:
            print("Model files not found. Detector will use rule-based heuristics until trained.")

    def analyze_reading(self, reading: Dict[str, Any], baseline_flow_lpm: float = 380.0, baseline_pressure_bar: float = 6.8) -> Dict[str, Any]:
        """
        Analyzes a single sensor reading and produces diagnosis, leak probability,
        severity, air loss estimation, and diagnostic explanation.
        """
        df_input = pd.DataFrame([{
            'pressure_bar': float(reading.get('pressure_bar', 6.5)),
            'airflow_lpm': float(reading.get('airflow_lpm', 380.0)),
            'power_kw': float(reading.get('power_kw', 45.0)),
            'temperature_c': float(reading.get('temperature_c', 42.0)),
            'production_load_pct': float(reading.get('production_load_pct', 50.0)),
            'runtime_hours': float(reading.get('runtime_hours', 1000.0))
        }])

        p = df_input['pressure_bar'].iloc[0]
        q = df_input['airflow_lpm'].iloc[0]
        kw = df_input['power_kw'].iloc[0]
        load = df_input['production_load_pct'].iloc[0]

        # 1. Physics expected baseline
        expected_q = baseline_flow_lpm * (0.3 + 0.7 * (load / 100.0))
        excess_flow = max(0.0, q - expected_q)
        excess_pct = ((q - expected_q) / max(expected_q, 1.0)) * 100.0
        pressure_drop = max(0.0, baseline_pressure_bar - p)
        pressure_drop_pct = (pressure_drop / baseline_pressure_bar) * 100.0

        # Default fallback results
        is_anomaly = False
        anomaly_score = 0.15
        leak_probability = 0.05
        predicted_class = "Normal"
        severity = "NORMAL"
        explanation_points = []

        # 2. ML Prediction if models loaded
        if self.rf_classifier is not None and self.iso_forest is not None:
            features = extract_features(df_input, baseline_flow_lpm, baseline_pressure_bar)
            features_scaled = self.scaler.transform(features)

            # Isolation Forest anomaly score (-1 for anomaly, raw decision func)
            iso_raw_score = -float(self.iso_forest.decision_function(features_scaled)[0])
            iso_anomaly = bool(self.iso_forest.predict(features_scaled)[0] == -1)

            # Random Forest classification
            rf_probs = self.rf_classifier.predict_proba(features)[0]
            rf_classes = self.rf_classifier.classes_
            rf_pred_idx = int(np.argmax(rf_probs))
            predicted_label = int(rf_classes[rf_pred_idx])
            class_labels = {
                0: "Normal",
                1: "Minor_Leak",
                2: "Moderate_Leak",
                3: "Critical_Leak",
                4: "Regulator_Fault"
            }
            predicted_class = class_labels.get(predicted_label, "Unknown")

            # Prob of leak is sum of minor, moderate, critical leak probs
            leak_probability = float(sum(
                probability for label, probability in zip(rf_classes, rf_probs)
                if int(label) in (1, 2, 3)
            ))
            anomaly_score = float(np.clip(iso_raw_score + 0.5, 0.0, 1.0))
            is_anomaly = iso_anomaly or predicted_label > 0
        else:
            # Rule-based fallback if ML not yet initialized
            if excess_pct > 60.0 or (load < 10.0 and q > 120.0):
                predicted_class = "Critical_Leak"
                leak_probability = 0.88
                is_anomaly = True
                anomaly_score = 0.85
            elif excess_pct > 30.0:
                predicted_class = "Moderate_Leak"
                leak_probability = 0.65
                is_anomaly = True
                anomaly_score = 0.62
            elif excess_pct > 15.0:
                predicted_class = "Minor_Leak"
                leak_probability = 0.38
                is_anomaly = True
                anomaly_score = 0.35

        # 3. Hybrid Rule-Based Validation & Severity Mapping
        if predicted_class == "Critical_Leak" or excess_pct > 70.0 or (pressure_drop > 1.2 and excess_flow > 200.0):
            severity = "CRITICAL"
        elif predicted_class == "Moderate_Leak" or excess_pct > 30.0:
            severity = "MODERATE"
        elif predicted_class == "Minor_Leak" or excess_pct > 15.0:
            severity = "MINOR"
        elif predicted_class == "Regulator_Fault":
            severity = "WARNING"
        else:
            severity = "NORMAL"

        # 4. Pattern Explanation Generation
        if severity == "CRITICAL":
            explanation_points.append(f"Severe airflow surge: {q:.1f} L/min is +{excess_pct:.1f}% above expected baseline ({expected_q:.1f} L/min) at {load:.0f}% load.")
            if pressure_drop > 0.5:
                explanation_points.append(f"Significant line pressure decay: {p:.2f} bar (dropped {pressure_drop:.2f} bar / -{pressure_drop_pct:.1f}%).")
            explanation_points.append(f"Compressor electrical draw elevated to {kw:.1f} kW to maintain system header.")
        elif severity == "MODERATE":
            explanation_points.append(f"Elevated airflow: {q:.1f} L/min is +{excess_pct:.1f}% higher than nominal baseline ({expected_q:.1f} L/min).")
            if pressure_drop > 0.3:
                explanation_points.append(f"Downstream pressure degraded to {p:.2f} bar.")
        elif severity == "MINOR":
            explanation_points.append(f"Marginal airflow deviation (+{excess_pct:.1f}%) observed while load is steady.")
        elif predicted_class == "Regulator_Fault":
            explanation_points.append(f"Abnormal pressure restriction: pressure dropped to {p:.2f} bar despite low demand. Suspected clogged line filter or faulty regulator.")
        else:
            explanation_points.append(f"Operational telemetry within normal thermodynamic tolerance (Flow: {q:.1f} L/min, Pressure: {p:.2f} bar).")

        explanation_str = " ".join(explanation_points)

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": round(anomaly_score, 4),
            "leak_probability": round(leak_probability, 4),
            "predicted_class": predicted_class,
            "severity": severity,
            "expected_airflow_lpm": round(expected_q, 1),
            "actual_airflow_lpm": round(q, 1),
            "estimated_lost_airflow_lpm": round(excess_flow, 1),
            "excess_percentage": round(excess_pct, 1),
            "pressure_bar": round(p, 2),
            "pressure_drop_bar": round(pressure_drop, 2),
            "power_kw": round(kw, 2),
            "pattern_explanation": explanation_str,
            "model_used": "Hybrid_IsolationForest_RandomForest_v1"
        }

