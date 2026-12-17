'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import { BellRing, Check, RefreshCw } from 'lucide-react';

const SEV_COLOR: Record<string, string> = {
  CRITICAL: 'border-l-4 border-l-red-500 bg-red-500/5',
  WARNING: 'border-l-4 border-l-amber-500 bg-amber-500/5',
  INFO: 'border-l-4 border-l-blue-500 bg-blue-500/5',
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get('/alerts');
      setAlerts(res.data.data || []);
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); const t = setInterval(fetchData, 5000); return () => clearInterval(t); }, [fetchData]);

  const acknowledge = async (id: number) => {
    await api.put(`/alerts/${id}/acknowledge`);
    fetchData();
  };

  const resolve = async (id: number) => {
    await api.put(`/alerts/${id}/resolve`);
    fetchData();
  };

  const filtered = filter === 'ALL' ? alerts : alerts.filter(a => a.severity === filter || a.status === filter);

  const unread = alerts.filter(a => a.status === 'UNREAD').length;
  const critical = alerts.filter(a => a.severity === 'CRITICAL').length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Alert Management</h1>
          <p className="text-gray-400 text-sm mt-1">{unread} unread · {critical} critical · Auto-refreshing every 5s</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-1"><RefreshCw size={14}/>Refresh</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', val: alerts.length, color: 'text-white' },
          { label: 'Unread', val: unread, color: 'text-red-400' },
          { label: 'Critical', val: critical, color: 'text-red-400' },
          { label: 'Resolved', val: alerts.filter(a => a.status === 'RESOLVED').length, color: 'text-emerald-400' },
        ].map(item => (
          <div key={item.label} className="card p-4">
            <div className="text-xs text-gray-400">{item.label}</div>
            <div className={`text-3xl font-bold mt-1 ${item.color}`}>{item.val}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['ALL', 'UNREAD', 'ACKNOWLEDGED', 'RESOLVED', 'CRITICAL', 'WARNING'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === f ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>{f}</button>
        ))}
      </div>

      {/* Alert List */}
      <div className="space-y-2">
        {loading ? <div className="text-gray-400 animate-pulse text-sm">Loading alerts…</div>
          : filtered.length === 0 ? <div className="card p-8 text-center text-gray-500">No alerts in this category.</div>
          : filtered.map((a: any) => (
          <div key={a.id} className={`card p-4 ${SEV_COLOR[a.severity] || ''}`}>
            <div className="flex items-start gap-3">
              <div className={`mt-1 flex-shrink-0 w-2.5 h-2.5 rounded-full ${a.severity === 'CRITICAL' ? 'bg-red-500' : a.severity === 'WARNING' ? 'bg-amber-500' : 'bg-blue-500'} ${a.status === 'UNREAD' ? 'animate-pulse' : ''}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2 flex-wrap">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${a.severity === 'CRITICAL' ? 'badge-critical' : a.severity === 'WARNING' ? 'badge-warning' : 'badge-info'}`}>{a.severity}</span>
                  <span className="text-xs text-gray-500 font-mono">{a.category}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ml-auto ${a.status === 'RESOLVED' ? 'badge-healthy' : a.status === 'ACKNOWLEDGED' ? 'badge-info' : 'text-red-400'}`}>{a.status}</span>
                </div>
                <div className="text-sm font-semibold text-white mt-1">{a.title}</div>
                <div className="text-xs text-gray-400 mt-0.5">{a.message}</div>
                {a.acknowledged_by && <div className="text-xs text-gray-500 mt-1">Acknowledged by: {a.acknowledged_by}</div>}
              </div>
              <div className="flex gap-2 flex-shrink-0 ml-2">
                {a.status === 'UNREAD' && (
                  <button onClick={() => acknowledge(a.id)} className="btn-secondary text-xs py-1.5 flex items-center gap-1"><Check size={12}/>Acknowledge</button>
                )}
                {a.status !== 'RESOLVED' && (
                  <button onClick={() => resolve(a.id)} className="btn-success text-xs py-1.5">Resolve</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

