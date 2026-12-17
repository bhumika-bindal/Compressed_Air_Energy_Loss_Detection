'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import { DollarSign, TrendingDown, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function FinancialPage() {
  const [data, setData] = useState<any>(null);
  const [repairCost, setRepairCost] = useState('2000');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get('/analytics/financial-loss');
      setData(res.data);
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const grandTotal = data?.grandTotalInr || 0;
  const zones = data?.zoneSummary || [];
  const dailyLoss = data?.estimatedDailyCostInr || 0;
  const monthlyLoss = data?.estimatedMonthlyCostInr || 0;
  const roiCost = Number(repairCost) || 0;
  const paybackDays = roiCost > 0 && dailyLoss > 0 ? (roiCost / dailyLoss).toFixed(1) : '—';
  const annualSavings = dailyLoss * 365;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Financial Impact & ROI Calculator</h1>
          <p className="text-gray-400 text-sm mt-1">Estimates from stored daily loss records; payback is unavailable when no recent loss data exists</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-1"><RefreshCw size={14}/>Refresh</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Est. Daily Loss', val: `₹${dailyLoss.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, sub: 'Per day' },
          { label: 'Est. Monthly Loss', val: `₹${monthlyLoss.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, sub: 'Per month' },
          { label: 'Est. Annual Projection', val: `₹${annualSavings.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, sub: 'If unresolved · recent 7-day average' },
          { label: 'Active Leak Zones', val: zones.filter((z: any) => z.totalCostInr > 0).length, sub: `Of ${zones.length} total zones` }
        ].map(item => (
          <div key={item.label} className="card p-5">
            <div className="text-xs text-gray-400 mb-1">{item.label}</div>
            <div className="text-2xl font-bold text-white">{item.val}</div>
            <div className="text-xs text-gray-500 mt-1">{item.sub}</div>
          </div>
        ))}
      </div>

      {/* Zone Financial Table */}
      <div className="card overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-800"><h3 className="text-sm font-semibold text-white">Zone-wise Financial Loss Breakdown</h3></div>
        <table className="w-full min-w-[640px]">
          <thead className="bg-gray-800/50">
            <tr>{['Zone', 'Total Loss (₹)', 'Energy Wasted (kWh)', 'CO₂ (kg)', 'Priority'].map(h => <th key={h} className="table-header px-4 text-left">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={5} className="table-cell px-4 text-center text-gray-500">Loading…</td></tr>
              : zones.length === 0 ? <tr><td colSpan={5} className="table-cell px-4 text-center text-gray-500">No financial data. Trigger a simulation scenario.</td></tr>
              : zones.sort((a: any, b: any) => b.totalCostInr - a.totalCostInr).map((z: any, i: number) => (
              <tr key={z.zone_id} className="hover:bg-gray-800/30">
                <td className="table-cell px-4"><div className="font-semibold text-xs">{z.zone_code}</div><div className="text-gray-400 text-xs">{z.zone_name}</div></td>
                <td className={`table-cell px-4 font-bold ${z.totalCostInr > 5000 ? 'text-red-400' : z.totalCostInr > 1000 ? 'text-amber-400' : 'text-gray-400'}`}>₹{z.totalCostInr.toLocaleString('en-IN')}</td>
                <td className="table-cell px-4 font-mono">{z.totalKwh.toFixed(1)}</td>
                <td className="table-cell px-4 font-mono">{z.totalCo2.toFixed(1)}</td>
                <td className="table-cell px-4"><span className={`text-xs px-2 py-0.5 rounded font-semibold ${i === 0 ? 'badge-critical' : i < 3 ? 'badge-warning' : 'badge-info'}`}>P{i + 1}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ROI Calculator */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><TrendingDown size={16} className="text-emerald-400"/>Repair ROI Calculator</h3>
        <p className="text-xs text-gray-500 mb-4">Projection uses the recent seven-day average from estimated loss records; it is not a guaranteed saving.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-sm text-gray-300 font-medium">Estimated Repair Cost (₹)</label>
            <input type="number" className="input w-full mt-2" value={repairCost} onChange={e => setRepairCost(e.target.value)} placeholder="Enter repair cost in INR" />
            <p className="text-xs text-gray-500 mt-1">Include labour, parts, and downtime.</p>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-gray-800"><span className="text-sm text-gray-400">Repair Cost</span><span className="text-sm font-bold text-white">₹{Number(repairCost).toLocaleString()}</span></div>
            <div className="flex justify-between py-2 border-b border-gray-800"><span className="text-sm text-gray-400">Daily Savings After Fix</span><span className="text-sm font-bold text-emerald-400">₹{dailyLoss.toFixed(2)}</span></div>
            <div className="flex justify-between py-2 border-b border-gray-800"><span className="text-sm text-gray-400">Payback Period</span><span className="text-sm font-bold text-blue-400">{paybackDays} days</span></div>
            <div className="flex justify-between py-2"><span className="text-sm text-gray-400">Annual Net Savings</span><span className="text-sm font-bold text-emerald-400">₹{(annualSavings - roiCost).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

