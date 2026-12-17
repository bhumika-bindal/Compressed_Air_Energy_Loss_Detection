'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Zap, Wind, Leaf, RefreshCw } from 'lucide-react';

export default function EnergyPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [energy, airLoss] = await Promise.all([api.get('/analytics/energy-loss?days=14'), api.get('/analytics/air-loss')]);
      setData({ energy: energy.data, airLoss: airLoss.data });
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); const t = setInterval(fetchData, 8000); return () => clearInterval(t); }, [fetchData]);

  const summary = data?.energy?.summary || {};
  const records = (data?.energy?.data || []).slice(0, 14).reverse();
  const liveZones = data?.airLoss?.live || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Energy Loss Analytics</h1>
          <p className="text-gray-400 text-sm mt-1">Engineering-based calculation: Wasted Air Volume × Specific Energy Consumption</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-1"><RefreshCw size={14}/>Refresh</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-5"><div className="flex items-center gap-2 mb-2"><Zap size={16} className="text-amber-400"/><span className="text-xs text-gray-400">Total Energy Wasted</span></div><div className="text-2xl font-bold text-white">{summary.totalEnergyWastedKwh} <span className="text-base text-gray-400">kWh</span></div><div className="text-xs text-gray-500 mt-1">Across {summary.recordCount} recorded periods</div></div>
        <div className="card p-5"><div className="flex items-center gap-2 mb-2"><Wind size={16} className="text-red-400"/><span className="text-xs text-gray-400">Total Financial Loss</span></div><div className="text-2xl font-bold text-white">₹{(summary.totalCostInr || 0).toLocaleString('en-IN')} </div><div className="text-xs text-gray-500 mt-1">At ₹8.50/kWh tariff (configurable)</div></div>
        <div className="card p-5"><div className="flex items-center gap-2 mb-2"><Leaf size={16} className="text-emerald-400"/><span className="text-xs text-gray-400">CO₂ Equivalent</span></div><div className="text-2xl font-bold text-white">{summary.totalCo2Kg} <span className="text-base text-gray-400">kg</span></div><div className="text-xs text-gray-500 mt-1">At 0.71 kg CO₂/kWh (Indian grid)</div></div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Daily Energy Wastage Trend (kWh)</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={records}>
            <defs><linearGradient id="eGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/><stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2533"/>
            <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }}/>
            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }}/>
            <Tooltip contentStyle={{ backgroundColor: '#1e2533', border: '1px solid #334155', borderRadius: '8px' }}/>
            <Area type="monotone" dataKey="energy_wasted_kwh" stroke="#f59e0b" fill="url(#eGrad)" strokeWidth={2} name="kWh Wasted"/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Live zone air loss */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-800"><h3 className="text-sm font-semibold text-white">Live Zone Air-Loss Snapshot</h3></div>
        <table className="w-full">
          <thead className="bg-gray-800/50">
            <tr>{['Zone', 'Severity', 'Actual (L/min)', 'Expected (L/min)', 'Wasted (L/min)', 'Excess %'].map(h => <th key={h} className="table-header px-4 text-left">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="table-cell px-4 text-center text-gray-500">Loading…</td></tr>
              : liveZones.length === 0 ? <tr><td colSpan={6} className="table-cell px-4 text-center text-gray-500">Start simulation for live data.</td></tr>
              : liveZones.map((z: any, i: number) => (
              <tr key={i} className="hover:bg-gray-800/30">
                <td className="table-cell px-4"><div className="font-semibold text-xs">{z.zone_code}</div><div className="text-gray-400 text-xs">{z.zone_name?.slice(0, 22)}</div></td>
                <td className="table-cell px-4"><span className={`text-xs font-semibold px-2 py-0.5 rounded ${z.severity === 'CRITICAL' ? 'badge-critical' : z.severity === 'MODERATE' ? 'badge-warning' : z.severity === 'MINOR' ? 'badge-warning' : 'badge-healthy'}`}>{z.severity}</span></td>
                <td className="table-cell px-4 font-mono">{z.actual_flow_lpm}</td>
                <td className="table-cell px-4 font-mono text-gray-400">{z.expected_flow_lpm}</td>
                <td className={`table-cell px-4 font-mono font-bold ${z.wasted_flow_lpm > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{z.wasted_flow_lpm}</td>
                <td className={`table-cell px-4 font-mono ${z.excess_pct > 30 ? 'text-red-400' : z.excess_pct > 15 ? 'text-amber-400' : 'text-gray-400'}`}>{z.excess_pct > 0 ? `+${z.excess_pct}%` : '0%'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

