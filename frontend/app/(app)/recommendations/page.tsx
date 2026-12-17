'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '../../../services/api';
import { Brain, CheckCircle, RefreshCw, ChevronDown } from 'lucide-react';

const PRIORITY_LABEL: Record<number, string> = { 1: 'P1 · Urgent', 2: 'P2 · High', 3: 'P3 · Medium', 4: 'P4 · Low' };
const PRIORITY_COLOR: Record<number, string> = { 1: 'badge-critical', 2: 'badge-warning', 3: 'badge-info', 4: 'bg-gray-700 text-gray-300 px-2 py-0.5 rounded text-xs font-semibold' };
const SEV_COLOR: Record<string, string> = { CRITICAL: 'border-red-500/30', MODERATE: 'border-amber-500/30', MINOR: 'border-blue-500/30' };

export default function RecommendationsPage() {
  const [recs, setRecs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState('ALL');

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get('/recommendations');
      setRecs(res.data.data || []);
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStatus = async (id: number, status: string) => {
    await api.put(`/recommendations/${id}`, { status });
    fetchData();
  };

  const toggle = (id: number) => {
    setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const filtered = filter === 'ALL' ? recs : recs.filter(r => r.status === filter);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">AI-Powered Maintenance Recommendations</h1>
          <p className="text-gray-400 text-sm mt-1">Rule-based engine with physics validation · Prioritised by financial impact</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-1"><RefreshCw size={14}/>Refresh</button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Recommendations', val: recs.length },
          { label: 'Pending', val: recs.filter(r => r.status === 'PENDING').length },
          { label: 'Scheduled', val: recs.filter(r => r.status === 'SCHEDULED').length },
          { label: 'Resolved', val: recs.filter(r => r.status === 'RESOLVED').length },
        ].map(item => (
          <div key={item.label} className="card p-4">
            <div className="text-xs text-gray-400">{item.label}</div>
            <div className="text-2xl font-bold text-white mt-1">{item.val}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['ALL', 'PENDING', 'SCHEDULED', 'IN_PROGRESS', 'RESOLVED'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === s ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>{s}</button>
        ))}
      </div>

      {/* Recommendations */}
      <div className="space-y-3">
        {loading ? <div className="text-gray-400 text-sm animate-pulse">Loading…</div>
          : filtered.length === 0 ? <div className="card p-8 text-center text-gray-500">No recommendations. Trigger a leak scenario to generate.</div>
          : filtered.map((r: any) => (
          <div key={r.id} className={`card border ${SEV_COLOR[r.severity] || 'border-gray-700'}`}>
            <div className="p-5 cursor-pointer" onClick={() => toggle(r.id)}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={PRIORITY_COLOR[r.maintenance_priority] || 'badge-info'}>{PRIORITY_LABEL[r.maintenance_priority] || `P${r.maintenance_priority}`}</span>
                    <span className={`text-xs font-semibold ${r.severity === 'CRITICAL' ? 'text-red-400' : r.severity === 'MODERATE' ? 'text-amber-400' : 'text-blue-400'}`}>{r.severity}</span>
                    <span className={`ml-auto text-xs px-2 py-0.5 rounded ${r.status === 'RESOLVED' ? 'badge-healthy' : r.status === 'PENDING' ? 'badge-critical' : 'badge-info'}`}>{r.status}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{r.issue_title}</h3>
                  <p className="text-xs text-gray-400 mt-1 line-clamp-2">{r.probable_cause}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs text-gray-500">Monthly Loss</div>
                  <div className="text-lg font-bold text-red-400">₹{Number(r.estimated_monthly_loss_inr || 0).toLocaleString('en-IN')}</div>
                  <div className="text-xs text-gray-500 mt-1">Payback: {r.roi_payback_days} days</div>
                </div>
              </div>
            </div>
            {expanded.has(r.id) && (
              <div className="px-5 pb-5 border-t border-gray-800/50 pt-4">
                <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                  <div>
                    <div className="text-xs text-gray-400 font-semibold mb-1">PROBABLE CAUSE</div>
                    <p className="text-gray-300">{r.probable_cause}</p>
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 font-semibold mb-1">RECOMMENDED ACTION</div>
                    <p className="text-gray-300 whitespace-pre-line">{r.recommended_action}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="card p-3"><div className="text-xs text-gray-400">Repair Cost</div><div className="text-sm font-bold text-white">₹{Number(r.estimated_repair_cost_inr || 0).toLocaleString()}</div></div>
                  <div className="card p-3"><div className="text-xs text-gray-400">ROI Payback</div><div className="text-sm font-bold text-blue-400">{r.roi_payback_days} days</div></div>
                  <div className="card p-3"><div className="text-xs text-gray-400">Annual Savings</div><div className="text-sm font-bold text-emerald-400">₹{(r.estimated_monthly_loss_inr * 12).toLocaleString('en-IN')}</div></div>
                </div>
                <div className="flex gap-2">
                  {['SCHEDULED', 'IN_PROGRESS', 'RESOLVED'].map(s => (
                    <button key={s} onClick={() => handleStatus(r.id, s)} className="btn-secondary text-xs py-1.5">{s.replace('_', ' ')}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

