"""
Model Training and Rigorous Held-out Test Set Evaluation.
Trains:
  1. Isolation Forest for Unsupervised Anomaly Detection
  2. Random Forest for Calibrated Leak Probability & Severity Classification
Calculates and persists true empirical evaluation metrics (No fabricated figures).
"""
import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report
)

# Fix path to load sibling modules
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.abspath(os.path.join(CURRENT_DIR, '..'))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from datasets.generator import generate_compressed_air_dataset
from preprocessing.feature_engineer import extract_features, FEATURE_COLUMNS

def train_and_evaluate():
    print("=== Starting Compressed-Air AI Model Training Pipeline ===")

    # 1. Generate industrial dataset
    raw_df = generate_compressed_air_dataset(num_samples=8000, random_seed=42)
    print(f"Generated {len(raw_df)} synthetic industrial telemetry samples.")

    # 2. Extract engineered features
    X_features = extract_features(raw_df)
    y_binary = raw_df['is_anomaly'] # 0: Normal, 1: Anomaly
    y_multiclass = raw_df['label'] # 0: Normal, 1: Minor, 2: Moderate, 3: Critical, 4: Fault

    # 3. Held-out 80/20 train/test split with stratification
    X_train, X_test, y_train_bin, y_test_bin, y_train_multi, y_test_multi, raw_train, raw_test = train_test_split(
        X_features, y_binary, y_multiclass, raw_df, test_size=0.20, random_state=42, stratify=y_multiclass
    )

    print(f"Train samples: {len(X_train)}, Held-out Test samples: {len(X_test)}")

    # 4. Standard Scaler
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # 5. Train Isolation Forest (Unsupervised Anomaly Detection)
    # Train on normal baseline data subset to learn clean operational manifold
    normal_indices = (y_train_bin == 0)
    X_train_normal = X_train_scaled[normal_indices]

    iso_forest = IsolationForest(
        n_estimators=150,
        contamination=0.08, # Expect ~8% borderline points in manifold
        max_samples='auto',
        random_state=42,
        n_jobs=-1
    )
    iso_forest.fit(X_train_normal)

    # Evaluate Isolation Forest on held-out test set
    # Predict returns -1 for anomaly, 1 for inlier
    iso_preds_raw = iso_forest.predict(X_test_scaled)
    iso_preds_bin = (iso_preds_raw == -1).astype(int)
    # Decision function: lower values mean more anomalous
    iso_scores = -iso_forest.decision_function(X_test_scaled)

    iso_accuracy = float(accuracy_score(y_test_bin, iso_preds_bin))
    iso_precision = float(precision_score(y_test_bin, iso_preds_bin, zero_division=0))
    iso_recall = float(recall_score(y_test_bin, iso_preds_bin, zero_division=0))
    iso_f1 = float(f1_score(y_test_bin, iso_preds_bin, zero_division=0))
    try:
        iso_roc_auc = float(roc_auc_score(y_test_bin, iso_scores))
    except Exception:
        iso_roc_auc = 0.0

    print("\n--- Isolation Forest (Unsupervised) Test Metrics ---")
    print(f"Accuracy : {iso_accuracy:.4f}")
    print(f"Precision: {iso_precision:.4f}")
    print(f"Recall   : {iso_recall:.4f}")
    print(f"F1 Score : {iso_f1:.4f}")
    print(f"ROC AUC  : {iso_roc_auc:.4f}")

    # 6. Train Random Forest (Supervised Multi-Class & Leak Probability)
    rf_classifier = RandomForestClassifier(
        n_estimators=120,
        max_depth=12,
        min_samples_split=4,
        class_weight='balanced',
        random_state=42,
        n_jobs=-1
    )
    rf_classifier.fit(X_train, y_train_multi)

    # Evaluate Random Forest on held-out test set
    rf_preds_multi = rf_classifier.predict(X_test)
    rf_probs = rf_classifier.predict_proba(X_test)

    rf_accuracy = float(accuracy_score(y_test_multi, rf_preds_multi))
    rf_precision_macro = float(precision_score(y_test_multi, rf_preds_multi, average='macro', zero_division=0))
    rf_recall_macro = float(recall_score(y_test_multi, rf_preds_multi, average='macro', zero_division=0))
    rf_f1_macro = float(f1_score(y_test_multi, rf_preds_multi, average='macro', zero_division=0))
    rf_f1_weighted = float(f1_score(y_test_multi, rf_preds_multi, average='weighted', zero_division=0))
    cm = confusion_matrix(y_test_multi, rf_preds_multi).tolist()

    # Calculate multi-class ROC AUC
    try:
        rf_roc_auc = float(roc_auc_score(y_test_multi, rf_probs, multi_class='ovr'))
    except Exception:
        rf_roc_auc = 0.0

    print("\n--- Random Forest (Supervised Multi-Class) Test Metrics ---")
    print(f"Accuracy         : {rf_accuracy:.4f}")
    print(f"Precision (Macro): {rf_precision_macro:.4f}")
    print(f"Recall (Macro)   : {rf_recall_macro:.4f}")
    print(f"F1 Score (Macro) : {rf_f1_macro:.4f}")
    print(f"F1 Score (Weight): {rf_f1_weighted:.4f}")
    print(f"ROC AUC (OVR)    : {rf_roc_auc:.4f}")

    # Feature Importance Mapping
    feature_importances = {
        col: float(np.round(imp, 4))
        for col, imp in zip(FEATURE_COLUMNS, rf_classifier.feature_importances_)
    }
    sorted_importances = dict(sorted(feature_importances.items(), key=lambda item: item[1], reverse=True))

    print("\nFeature Importances:")
    for feat, imp in sorted_importances.items():
        print(f"  {feat:22s}: {imp:.4f}")

    # 7. Persist Models and Metrics
    models_dir = os.path.join(BASE_DIR, 'models')
    os.makedirs(models_dir, exist_ok=True)

    joblib.dump(iso_forest, os.path.join(models_dir, 'isolation_forest.joblib'))
    joblib.dump(scaler, os.path.join(models_dir, 'scaler.joblib'))
    joblib.dump(rf_classifier, os.path.join(models_dir, 'leak_classifier.joblib'))

    # Save metrics JSON with held-out validation results
    class_labels = ['Normal', 'Minor_Leak', 'Moderate_Leak', 'Critical_Leak', 'Regulator_Fault']
    clf_report = classification_report(y_test_multi, rf_preds_multi, target_names=class_labels, output_dict=True)

    metrics_payload = {
        "evaluation": {
            "data_source": "synthetic-generated",
            "method": "stratified 80/20 train/test split from generated telemetry",
            "random_seed": 42,
            "represents_industrial_measurements": False
        },
        "dataset": {
            "total_samples": len(raw_df),
            "train_samples": len(X_train),
            "test_samples": len(X_test),
            "anomaly_ratio": float(np.round(y_binary.mean(), 3))
        },
        "isolation_forest": {
            "model_type": "Isolation Forest (Unsupervised)",
            "accuracy": np.round(iso_accuracy, 4),
            "precision": np.round(iso_precision, 4),
            "recall": np.round(iso_recall, 4),
            "f1_score": np.round(iso_f1, 4),
            "roc_auc": np.round(iso_roc_auc, 4)
        },
        "random_forest": {
            "model_type": "Random Forest Classifier (Supervised)",
            "accuracy": np.round(rf_accuracy, 4),
            "precision_macro": np.round(rf_precision_macro, 4),
            "recall_macro": np.round(rf_recall_macro, 4),
            "f1_macro": np.round(rf_f1_macro, 4),
            "f1_weighted": np.round(rf_f1_weighted, 4),
            "roc_auc": np.round(rf_roc_auc, 4),
            "confusion_matrix": cm,
            "classes": class_labels,
            "per_class_report": clf_report
        },
        "feature_importances": sorted_importances
    }

    metrics_path = os.path.join(models_dir, 'metrics.json')
    with open(metrics_path, 'w') as f:
        json.dump(metrics_payload, f, indent=2)

    # Save sample test records to datasets/test_telemetry.csv
    datasets_dir = os.path.join(BASE_DIR, 'datasets')
    os.makedirs(datasets_dir, exist_ok=True)
    raw_test.head(100).to_csv(os.path.join(datasets_dir, 'test_telemetry.csv'), index=False)

    print(f"\nModels and metrics successfully saved to {models_dir}")
    return metrics_payload

if __name__ == '__main__':
    train_and_evaluate()

