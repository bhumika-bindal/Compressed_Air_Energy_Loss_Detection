'use client';
import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Wind, RefreshCw } from 'lucide-react';

export default function ZonesPage() {
  const [zones, setZones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try { const res = await api.get('/zones'); setZones(res.data.data || []); } catch (e) {}
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, []);

  const STATUS_COLOR: Record<string, string> = { HEALTHY: 'badge-healthy', WARNING: 'badge-warning', CRITICAL: 'badge-critical' };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Monitoring Zones</h1>
          <p className="text-gray-400 text-sm mt-1">{zones.length} industrial zones under continuous compressed-air surveillance</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-1"><RefreshCw size={14}/>Refresh</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? <div className="text-gray-400 animate-pulse">Loading…</div>
          : zones.map(z => (
          <div key={z.id} className="card p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Wind size={14} className="text-blue-400"/>
                  <span className="font-mono text-xs text-blue-400">{z.code}</span>
                  <span className={STATUS_COLOR[z.status] || 'badge-info'}>{z.status}</span>
                </div>
                <h3 className="text-sm font-bold text-white mt-1">{z.name}</h3>
              </div>
            </div>
            <div className="text-xs text-gray-400 mb-3">{z.building} · {z.floor}</div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div><div className="text-gray-500">Baseline Flow</div><div className="font-mono text-gray-200">{z.baseline_flow_lpm} L/min</div></div>
              <div><div className="text-gray-500">Nom. Pressure</div><div className="font-mono text-gray-200">{z.normal_operating_pressure_bar} bar</div></div>
              <div><div className="text-gray-500">Critical Thresh.</div><div className="font-mono text-red-400">{z.critical_threshold_flow} L/min</div></div>
            </div>
            {z.description && <div className="text-xs text-gray-500 mt-3 border-t border-gray-800/50 pt-2">{z.description}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

