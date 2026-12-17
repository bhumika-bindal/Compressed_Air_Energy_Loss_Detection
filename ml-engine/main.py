"""
FastAPI Microservice for AI-Based Compressed-Air Energy Loss Detection.
Exposes REST endpoints for real-time anomaly detection, leak probability,
evaluation metrics, and physics-informed explainability.
"""
import os
import sys
import json
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure ml-engine root is in sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from detection.detector import AirLeakDetector
from training.train import train_and_evaluate

app = FastAPI(
    title="AI Compressed-Air Anomaly Detection Engine",
    description="Isolation Forest & Random Forest Hybrid Inference API for Industrial Leak Detection",
    version="1.0.0"
)

# Enable CORS for frontend and Node backend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

# Initialize detector
detector = AirLeakDetector()

class SensorTelemetryInput(BaseModel):
    zone_id: Optional[int] = Field(1, ge=1)
    compressor_id: Optional[int] = Field(1, ge=1)
    pressure_bar: float = Field(..., ge=0.0, le=20.0, allow_inf_nan=False, description="Measured air pressure in bar")
    airflow_lpm: float = Field(..., ge=0.0, le=5000.0, allow_inf_nan=False, description="Measured air flow rate in Liters/min")
    power_kw: float = Field(..., ge=0.0, le=500.0, allow_inf_nan=False, description="Measured electrical power in kW")
    temperature_c: float = Field(..., ge=-20.0, le=120.0, allow_inf_nan=False, description="Air / compressor temperature in Celsius")
    production_load_pct: float = Field(..., ge=0.0, le=100.0, allow_inf_nan=False, description="Production or line load percentage")
    runtime_hours: Optional[float] = Field(1000.0, ge=0.0, allow_inf_nan=False)
    baseline_flow_lpm: Optional[float] = Field(380.0, gt=0.0, allow_inf_nan=False)
    baseline_pressure_bar: Optional[float] = Field(6.8, gt=0.0, allow_inf_nan=False)

class BatchTelemetryInput(BaseModel):
    readings: List[SensorTelemetryInput] = Field(..., max_length=100)

@app.get("/")
def health_check():
    models_ready = (detector.iso_forest is not None and detector.rf_classifier is not None)
    return {
        "status": "ONLINE",
        "service": "Compressed-Air AI Detection Engine",
        "models_loaded": models_ready,
        "supported_models": ["Isolation Forest (Unsupervised)", "Random Forest (Supervised)", "Physics Rule Engine"],
        "version": "1.0.0"
    }

@app.post("/analyze")
def analyze_telemetry(payload: SensorTelemetryInput):
    """
    Analyzes live sensor reading for anomalies, leak probability, and severity.
    """
    try:
        result = detector.analyze_reading(
            reading=payload.model_dump(),
            baseline_flow_lpm=payload.baseline_flow_lpm or 380.0,
            baseline_pressure_bar=payload.baseline_pressure_bar or 6.8
        )
        result["zone_id"] = payload.zone_id
        result["compressor_id"] = payload.compressor_id
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

@app.post("/analyze/batch")
def analyze_batch(payload: BatchTelemetryInput):
    """
    Analyzes multiple readings in batch.
    """
    results = []
    for item in payload.readings:
        res = detector.analyze_reading(
            reading=item.model_dump(),
            baseline_flow_lpm=item.baseline_flow_lpm or 380.0,
            baseline_pressure_bar=item.baseline_pressure_bar or 6.8
        )
        res["zone_id"] = item.zone_id
        res["compressor_id"] = item.compressor_id
        results.append(res)
    return {
        "success": True,
        "count": len(results),
        "data": results
    }

@app.get("/metrics")
def get_model_metrics():
    """
    Returns empirical model evaluation metrics on held-out test dataset.
    Rigorously calculated without fabricated numbers.
    """
    metrics_path = os.path.join(CURRENT_DIR, 'models', 'metrics.json')
    if os.path.exists(metrics_path):
        with open(metrics_path, 'r') as f:
            metrics = json.load(f)
        return {
            "success": True,
            "metrics": metrics
        }
    else:
        raise HTTPException(status_code=503, detail="Evaluation metrics are not available. Run the training command explicitly.")

@app.post("/train")
def trigger_training():
    """
    Triggers re-training of Isolation Forest and Random Forest models
    and returns updated held-out evaluation metrics.
    """
    try:
        metrics = train_and_evaluate()
        detector.load_models()
        return {
            "success": True,
            "message": "Models successfully trained and persisted.",
            "metrics": metrics
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("ML_HOST", "127.0.0.1"),
        port=int(os.getenv("ML_PORT", "5001")),
        reload=False
    )

