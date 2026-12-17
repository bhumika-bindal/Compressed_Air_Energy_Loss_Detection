'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import { Play, Square, Zap, RefreshCw } from 'lucide-react';

const SCENARIOS = [
  { id: 'normal', label: 'Normal Operation', color: 'btn-success', desc: 'All zones operating within baseline.' },
  { id: 'zone03_sudden_leak', label: '⚡ Zone 03 Sudden Leak', color: 'btn-danger', desc: 'Critical pipeline fracture simulation.' },
  { id: 'zone07_gradual_decay', label: 'Zone 07 Valve Wear', color: 'bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all', desc: 'Gradual solenoid exhaust seepage.' },
  { id: 'off_shift_idle', label: 'Off-Shift Idle Leak', color: 'btn-secondary', desc: 'Continuous blow-by during idle period.' },
];

const SEV_COLOR: Record<string, string> = {
  CRITICAL: 'text-red-400 bg-red-500/10 border-red-500/20',
  MODERATE: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  MINOR: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  WARNING: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  NORMAL: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

export default function SimulationPage() {
  const [status, setStatus] = useState<any>({});
  const [live, setLive] = useState<any>({});
  const [loading, setLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    try {
      const [s, l] = await Promise.all([api.get('/simulation/status'), api.get('/simulation/live')]);
      setStatus(s.data.data || {});
      setLive(l.data.data || {});
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchStatus();
    const t = setInterval(fetchStatus, 3000);
    return () => clearInterval(t);
  }, [fetchStatus]);

  const handleStart = async () => { await api.post('/simulation/start'); fetchStatus(); };
  const handleStop = async () => { await api.post('/simulation/stop'); fetchStatus(); };
  const handleScenario = async (scenario: string) => { await api.post('/simulation/trigger', { scenario }); fetchStatus(); };

  const readings = live.readings || [];
  const detections = live.detections || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Sensor Monitoring</h1>
          <p className="text-gray-400 text-sm mt-1">Simulator and authenticated sensor submissions; source is identified per reading</p>
        </div>
        <button onClick={fetchStatus} className="btn-secondary flex items-center gap-1"><RefreshCw size={14} />Refresh</button>
      </div>

      {/* Controls */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${status.isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'}`} />
              <span className="text-sm font-semibold text-white">{status.isRunning ? 'TELEMETRY ACTIVE' : 'SIMULATION PAUSED'}</span>
            </div>
            <div className="text-xs text-gray-500 mt-0.5">Scenario: <span className="text-blue-400">{status.currentScenario || 'normal'}</span> · Cycles: {status.totalCycles || 0}</div>
          </div>
          <div className="flex gap-2 ml-auto">
            {!status.isRunning
              ? <button onClick={handleStart} className="btn-success flex items-center gap-2"><Play size={14} />Start Simulation</button>
              : <button onClick={handleStop} className="btn-danger flex items-center gap-2"><Square size={14} />Stop Simulation</button>
            }
          </div>
        </div>

        {/* Scenario Buttons */}
        <div className="border-t border-gray-800 pt-4">
          <div className="text-xs text-gray-400 mb-3 font-semibold uppercase tracking-wider">Inject Operational Scenario</div>
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map(sc => (
              <div key={sc.id} className="flex flex-col gap-0.5">
                <button onClick={() => handleScenario(sc.id)} className={`${sc.color} px-3 py-1.5 rounded-lg text-xs font-semibold transition-all`}>
                  {sc.label}
                </button>
                <span className="text-xs text-gray-500 px-1">{sc.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Readings Table */}
      <div className="card overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-800 flex items-center gap-2">
          <Zap size={16} className="text-amber-400" />
          <h3 className="text-sm font-semibold text-white">Live Zone Telemetry</h3>
          <span className="ml-auto text-xs text-gray-500">{readings.length} zones</span>
        </div>
        <table className="w-full min-w-[1050px]">
          <thead className="bg-gray-800/50">
            <tr>
              {['Zone', 'Building', 'Pressure (bar)', 'Airflow (L/min)', 'Power (kW)', 'Temp (°C)', 'Load %', 'AI Status', 'Leak Score', 'Source'].map(h => (
                <th key={h} className="table-header px-4 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={10} className="table-cell px-4 text-center text-gray-500">Loading telemetry…</td></tr>
            ) : readings.length === 0 ? (
              <tr><td colSpan={10} className="table-cell px-4 text-center text-gray-500">Start the simulation or submit an authenticated sensor reading to receive telemetry.</td></tr>
            ) : readings.map((r: any) => {
              const det = detections.find((d: any) => d.zone_id === r.zone_id) || {};
              const sev = det.severity || 'NORMAL';
              return (
                <tr key={r.zone_id} className="hover:bg-gray-800/30">
                  <td className="table-cell px-4">
                    <div className="font-semibold text-xs">{r.zone_code}</div>
                    <div className="text-gray-400 text-xs">{r.zone_name?.slice(0, 22)}</div>
                  </td>
                  <td className="table-cell px-4 text-gray-400 text-xs">{r.building?.slice(0, 20)}</td>
                  <td className={`table-cell px-4 font-mono text-sm ${r.pressure_bar < 5.5 ? 'text-red-400' : 'text-gray-200'}`}>{r.pressure_bar}</td>
                  <td className={`table-cell px-4 font-mono text-sm ${det.is_anomaly ? 'text-red-300 font-bold' : 'text-gray-200'}`}>{r.airflow_lpm}</td>
                  <td className="table-cell px-4 font-mono text-sm">{r.power_kw}</td>
                  <td className="table-cell px-4 font-mono text-sm">{r.temperature_c}</td>
                  <td className="table-cell px-4 font-mono text-sm">{r.production_load_pct}%</td>
                  <td className="table-cell px-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${SEV_COLOR[sev] || SEV_COLOR['NORMAL']}`}>{sev}</span>
                  </td>
                  <td className="table-cell px-4 font-mono text-sm">
                    <span className={det.leak_probability > 0.5 ? 'text-red-400 font-bold' : 'text-gray-400'}>
                      {det.leak_probability ? (det.leak_probability * 100).toFixed(0) + '%' : '—'}
                    </span>
                  </td>
                  <td className="table-cell px-4 text-xs text-gray-400">{r.is_simulated ? 'SIMULATED' : 'MEASURED'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

