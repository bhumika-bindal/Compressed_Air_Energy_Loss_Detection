'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import { Search, RefreshCw, AlertTriangle } from 'lucide-react';

const SEV_COLOR: Record<string, string> = {
  CRITICAL: 'text-red-400 bg-red-500/10 border-red-500/20',
  MODERATE: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  MINOR: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  WARNING: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  NORMAL: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

export default function DetectionPage() {
  const [detections, setDetections] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [metricsError, setMetricsError] = useState('');

  const fetchData = useCallback(async () => {
    const [detectionsResult, metricsResult] = await Promise.allSettled([
      api.get('/detection/results?latest=1'),
      api.get('/detection/metrics')
    ]);
    if (detectionsResult.status === 'fulfilled') {
      setDetections(detectionsResult.value.data.data || []);
    }
    if (metricsResult.status === 'fulfilled') {
      setMetrics(metricsResult.value.data.data || null);
      setMetricsError('');
    } else {
      setMetricsError('Evaluation metrics unavailable. Start the Python ML service to load verified model metrics.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
    const t = setInterval(fetchData, 4000);
    return () => clearInterval(t);
  }, [fetchData]);

  const filtered = filter === 'ALL' ? detections : detections.filter(d => d.severity === filter || d.predicted_class?.includes(filter.replace('_', ' ')));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Leak Detection Studio</h1>
          <p className="text-gray-400 text-sm mt-1">Isolation Forest + Random Forest hybrid anomaly detection · Synthetic-data evaluation</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-1"><RefreshCw size={14} />Refresh</button>
      </div>

      {/* Model Metrics Cards */}
      {metricsError && <div role="status" className="card p-4 text-sm text-amber-300">{metricsError}</div>}
      {metrics && (
        <>
        <p className="text-xs text-gray-500">Evaluation uses a generated synthetic dataset and held-out split; it does not represent measured plant performance.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <div className="text-xs text-gray-400 mb-1">Isolation Forest F1</div>
            <div className="text-xl font-bold text-white">{((metrics.isolation_forest?.f1_score || 0) * 100).toFixed(1)}%</div>
            <div className="text-xs text-gray-500 mt-1">Unsupervised · Held-out test set</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-gray-400 mb-1">Random Forest Accuracy</div>
            <div className="text-xl font-bold text-white">{((metrics.random_forest?.accuracy || 0) * 100).toFixed(1)}%</div>
            <div className="text-xs text-gray-500 mt-1">Supervised multi-class · n={metrics.dataset?.test_samples}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-gray-400 mb-1">ROC AUC (Random Forest)</div>
            <div className="text-xl font-bold text-white">{((metrics.random_forest?.roc_auc || 0) * 100).toFixed(1)}%</div>
            <div className="text-xs text-gray-500 mt-1">One-vs-Rest multi-class</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-gray-400 mb-1">Training Dataset</div>
            <div className="text-xl font-bold text-white">{(metrics.dataset?.total_samples || 0).toLocaleString()}</div>
            <div className="text-xs text-gray-500 mt-1">Synthetic samples · {metrics.dataset?.test_samples || 0} held out</div>
          </div>
        </div>
        </>
      )}

      {/* Top feature importance */}
      {metrics?.feature_importances && (
        <div className="card p-5">
          <div className="text-sm font-semibold text-gray-300 mb-4">Feature Importance (Random Forest)</div>
          <div className="space-y-2">
            {Object.entries(metrics.feature_importances).slice(0, 6).map(([feat, imp]: any) => (
              <div key={feat} className="flex items-center gap-3">
                <div className="text-xs text-gray-400 w-48 truncate font-mono">{feat}</div>
                <div className="flex-1 bg-gray-800 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${(imp * 100).toFixed(0)}%` }} />
                </div>
                <div className="text-xs text-gray-400 w-12 text-right">{(imp * 100).toFixed(1)}%</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2">
        {['ALL', 'CRITICAL', 'MODERATE', 'MINOR', 'NORMAL'].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === s ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Detections */}
      <div className="space-y-3">
        {loading ? <div className="text-gray-400 text-sm animate-pulse">Analyzing sensor data…</div>
          : filtered.length === 0 ? <div className="card p-8 text-center text-gray-500">No detections. Start the simulation to see live AI analysis.</div>
          : filtered.map((d: any, idx: number) => (
          <div key={idx} className={`card p-5 border ${SEV_COLOR[d.severity] || ''}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded border ${SEV_COLOR[d.severity]}`}>{d.severity}</span>
                  <span className="text-xs text-gray-400 font-mono">{d.predicted_class?.replace('_', ' ')}</span>
                  <span className="text-xs text-gray-500">{d.zone_code || `Zone ID: ${d.zone_id}`}</span>
                  {d.engine === 'rule-fallback' && <span className="text-xs text-amber-300">Rule fallback · ML offline</span>}
                </div>
                <p className="text-sm text-gray-200">{d.pattern_explanation}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-xs text-gray-400">Model Leak Score</div>
                <div className={`text-2xl font-bold ${d.leak_probability > 0.7 ? 'text-red-400' : d.leak_probability > 0.3 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {((d.leak_probability || 0) * 100).toFixed(0)}%
                </div>
                <div className="text-xs text-gray-500">Uncalibrated anomaly score: {((d.anomaly_score || 0) * 100).toFixed(0)}%</div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-800/50">
              <div><div className="text-xs text-gray-500">Actual Flow</div><div className="text-sm font-mono text-white">{d.actual_airflow_lpm} L/min</div></div>
              <div><div className="text-xs text-gray-500">Expected Flow</div><div className="text-sm font-mono text-white">{d.expected_airflow_lpm} L/min</div></div>
              <div><div className="text-xs text-gray-500">Air Lost</div><div className="text-sm font-mono text-red-400">{d.estimated_lost_airflow_lpm} L/min</div></div>
              <div><div className="text-xs text-gray-500">Excess %</div><div className="text-sm font-mono text-amber-400">+{d.excess_percentage}%</div></div>
            </div>
            {d.loss_metrics && (
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div><div className="text-xs text-gray-500">Daily Energy</div><div className="text-sm font-mono text-yellow-400">{d.loss_metrics.energyLoss?.dailyKwh} kWh</div></div>
                <div><div className="text-xs text-gray-500">Daily Cost</div><div className="text-sm font-mono text-red-400">₹{d.loss_metrics.financialLoss?.dailyInr}</div></div>
                <div><div className="text-xs text-gray-500">Monthly Loss</div><div className="text-sm font-mono text-red-400">₹{d.loss_metrics.financialLoss?.monthlyInr}</div></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

