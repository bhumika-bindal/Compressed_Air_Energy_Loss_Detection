import os
import sys
import unittest

import numpy as np
import pandas as pd

ENGINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ENGINE_DIR not in sys.path:
    sys.path.insert(0, ENGINE_DIR)

from detection.detector import AirLeakDetector
from preprocessing.feature_engineer import FEATURE_COLUMNS, extract_features


class DetectionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.detector = AirLeakDetector()

    def test_feature_columns_and_inference_share_a_finite_feature_vector(self):
        raw = pd.DataFrame([{
            "pressure_bar": 6.8,
            "airflow_lpm": 247.0,
            "power_kw": 45.0,
            "temperature_c": 42.0,
            "production_load_pct": 50.0,
            "runtime_hours": 1000.0,
        }])
        features = extract_features(raw, 380.0, 6.8)
        self.assertEqual(list(features.columns), FEATURE_COLUMNS)
        self.assertTrue(np.isfinite(features.to_numpy()).all())

        result = self.detector.analyze_reading(raw.iloc[0].to_dict(), 380.0, 6.8)
        self.assertIn(result["predicted_class"], {
            "Normal", "Minor_Leak", "Moderate_Leak", "Critical_Leak", "Regulator_Fault"
        })
        self.assertGreaterEqual(result["leak_probability"], 0.0)
        self.assertLessEqual(result["leak_probability"], 1.0)

    def test_severe_flow_and_pressure_deviation_is_reported_as_critical(self):
        reading = {
            "pressure_bar": 5.0,
            "airflow_lpm": 747.0,
            "power_kw": 70.0,
            "temperature_c": 50.0,
            "production_load_pct": 50.0,
            "runtime_hours": 1000.0,
        }
        result = self.detector.analyze_reading(reading, 380.0, 6.8)
        self.assertTrue(result["is_anomaly"])
        self.assertEqual(result["severity"], "CRITICAL")
        self.assertGreater(result["estimated_lost_airflow_lpm"], 0.0)


if __name__ == "__main__":
    unittest.main()
