'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Activity, Cpu, Wind, Zap, DollarSign, AlertTriangle, Leaf, TrendingUp } from 'lucide-react';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
const SEV_COLORS: Record<string, string> = { CRITICAL: '#ef4444', WARNING: '#f59e0b', HEALTHY: '#10b981', NORMAL: '#10b981' };

function KPICard({ title, value, unit, sub, icon: Icon, color }: any) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
      <div className="text-2xl font-bold text-white">{value}<span className="text-base text-gray-400 ml-1">{unit}</span></div>
      <div className="text-sm text-gray-400 mt-1">{title}</div>
      {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      if (res.data.success) setData(res.data.data);
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 5000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  if (loading) return (
    <div className="p-8">
      <div className="text-gray-400 animate-pulse text-sm">Loading dashboard…</div>
    </div>
  );

  const kpis = data?.kpis || {};
  const trend = data?.trend || [];
  const topZones = data?.topZones || [];
  const recentAlerts = data?.recentAlerts || [];

  const zoneDist = [
    { name: 'Healthy', value: kpis.healthyZones || 0 },
    { name: 'Warning', value: kpis.warningZones || 0 },
    { name: 'Critical', value: kpis.criticalZones || 0 }
  ];
  const pieColors = ['#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">System Overview Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">
            Estimated compressed-air loss insights · {data?.simulationStatus?.isRunning ? 'Telemetry running' : 'Latest stored estimates'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full animate-pulse ${data?.simulationStatus?.isRunning ? 'bg-emerald-400' : 'bg-gray-500'}`} />
          <span className="text-xs text-gray-400">{data?.simulationStatus?.isRunning ? 'Telemetry LIVE' : 'Simulation Paused'}</span>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Active Compressors" value={kpis.activeCompressors} unit={`/ ${kpis.totalCompressors}`} icon={Cpu} color="bg-blue-600" sub="Currently running" />
        <KPICard title="Healthy Zone Share" value={kpis.systemEfficiency} unit="%" icon={TrendingUp} color={kpis.systemEfficiency > 75 ? 'bg-emerald-600' : 'bg-amber-600'} sub={`${kpis.healthyZones}/${kpis.totalZones} zones currently healthy`} />
        <KPICard title="Critical Alerts" value={kpis.criticalAlerts} unit="" icon={AlertTriangle} color={kpis.criticalAlerts > 0 ? 'bg-red-600' : 'bg-emerald-600'} sub={`${kpis.unreadAlerts} unread total`} />
        <KPICard title="Daily Energy Waste" value={kpis.dailyEnergyWastedKwh} unit="kWh" icon={Zap} color="bg-amber-600" sub="Engineering estimate" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Est. Monthly Loss" value={`₹${(kpis.monthlyFinancialLossInr || 0).toLocaleString('en-IN')}`} unit="" icon={DollarSign} color="bg-red-700" sub="Based on configured tariff" />
        <KPICard title="Estimated Excess Flow" value={kpis.totalLeakRateLpm} unit="L/min" icon={Wind} color="bg-purple-600" sub="Average from stored loss records" />
        <KPICard title="Estimated CO₂e Emissions" value={kpis.totalCo2Kg} unit="kg" icon={Leaf} color="bg-teal-600" sub="Associated with recorded losses" />
        <KPICard title="Zones Monitored" value={kpis.totalZones} unit="" icon={Activity} color="bg-indigo-600" sub={`${kpis.criticalZones} critical · ${kpis.warningZones} warning`} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Energy Trend */}
        <div className="lg:col-span-2 card p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">7-Day Energy Wastage Trend (kWh)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="eGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2533" />
              <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e2533', border: '1px solid #334155', borderRadius: '8px' }} labelStyle={{ color: '#f0f4ff' }} />
              <Area type="monotone" dataKey="energyKwh" stroke="#f59e0b" fill="url(#eGrad)" strokeWidth={2} name="kWh Wasted" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Zone Health Pie */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Zone Health Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={zoneDist} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                {zoneDist.map((_, i) => <Cell key={i} fill={pieColors[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e2533', border: '1px solid #334155', borderRadius: '8px' }} />
              <Legend formatter={(v) => <span className="text-gray-300 text-xs">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top Loss Zones */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Top 5 Zones by Estimated Financial Loss</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topZones} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2533" />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis type="category" dataKey="code" tick={{ fill: '#94a3b8', fontSize: 11 }} width={65} />
              <Tooltip contentStyle={{ backgroundColor: '#1e2533', border: '1px solid #334155', borderRadius: '8px' }} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Loss']} />
              <Bar dataKey="totalLossInr" fill="#ef4444" radius={[0, 4, 4, 0]} name="Loss (₹)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Alerts */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Recent Alerts</h3>
          <div className="space-y-2">
            {recentAlerts.length === 0 && <p className="text-gray-500 text-sm">No alerts.</p>}
            {recentAlerts.map((a: any) => (
              <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-800/50">
                <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${a.severity === 'CRITICAL' ? 'bg-red-500' : a.severity === 'WARNING' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-gray-200 truncate">{a.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5 truncate">{a.message?.slice(0, 80)}…</div>
                </div>
                <span className={`flex-shrink-0 text-xs px-1.5 py-0.5 rounded ${a.status === 'UNREAD' ? 'badge-critical' : 'badge-info'}`}>{a.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Financial Summary Bar */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">7-Day Financial Loss Trend (₹)</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2533" />
            <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
            <Tooltip contentStyle={{ backgroundColor: '#1e2533', border: '1px solid #334155', borderRadius: '8px' }} formatter={(v: any) => [`₹${Number(v).toFixed(2)}`, 'Cost']} />
            <Bar dataKey="costInr" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Daily Loss (₹)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

