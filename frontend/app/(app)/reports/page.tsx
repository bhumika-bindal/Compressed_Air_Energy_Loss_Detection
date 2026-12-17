'use client';
import { useState } from 'react';
import api from '../../../services/api';
import { FileText, Download, RefreshCw } from 'lucide-react';

const REPORT_TYPES = [
  { id: 'energy', label: 'Daily Energy Loss Report', desc: 'Zone-wise energy wastage records with kWh, cost, and CO₂ data.' },
  { id: 'alerts', label: 'Alert History Report', desc: 'All system alerts with severity, status, and acknowledgement details.' },
  { id: 'recommendations', label: 'Maintenance Recommendations', desc: 'AI-generated maintenance work orders with ROI analysis.' },
  { id: 'compressors', label: 'Compressor Performance Report', desc: 'All registered compressors with status and configuration.' },
];

export default function ReportsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/summary');
      setSummary(res.data.data);
    } catch (e) {}
    finally { setLoading(false); }
  };

  const downloadReport = async (type: string, format: string) => {
    try {
      const res = await api.get(`/reports/export?type=${type}&format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json'
      });
      const blob = new Blob([format === 'csv' ? res.data : JSON.stringify(res.data, null, 2)], {
        type: format === 'csv' ? 'text/csv' : 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `${type}_report.${format}`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Export failed. Ensure the backend is running.');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports & Analytics Export</h1>
          <p className="text-gray-400 text-sm mt-1">Download compressed-air intelligence reports in CSV or JSON format</p>
        </div>
        <button onClick={fetchSummary} className="btn-secondary flex items-center gap-1" disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''}/>Generate Summary
        </button>
      </div>

      {/* Summary Report */}
      {summary && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">System Summary · Generated at {new Date(summary.generatedAt).toLocaleString()}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><div className="text-xs text-gray-400">Total Compressors</div><div className="text-xl font-bold text-white">{summary.compressors?.total}</div><div className="text-xs text-emerald-400">{summary.compressors?.running} Running</div></div>
            <div><div className="text-xs text-gray-400">Monitored Zones</div><div className="text-xl font-bold text-white">{summary.zones?.total}</div><div className="text-xs text-red-400">{summary.zones?.critical} Critical</div></div>
            <div><div className="text-xs text-gray-400">Energy Wasted (est.)</div><div className="text-xl font-bold text-white">{summary.energyLoss?.totalKwh} kWh</div><div className="text-xs text-gray-500">Monthly: {summary.energyLoss?.estimatedMonthlyKwh} kWh</div></div>
            <div><div className="text-xs text-gray-400">Financial Loss (est.)</div><div className="text-xl font-bold text-white">₹{summary.financialLoss?.totalInr?.toLocaleString()}</div><div className="text-xs text-gray-500">Monthly: ₹{summary.financialLoss?.estimatedMonthlyInr?.toLocaleString()}</div></div>
          </div>
        </div>
      )}

      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_TYPES.map(r => (
          <div key={r.id} className="card p-5">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-600/20 rounded-lg"><FileText size={18} className="text-blue-400"/></div>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-white">{r.label}</h3>
                <p className="text-xs text-gray-400 mt-1 mb-3">{r.desc}</p>
                <div className="flex gap-2">
                  <button onClick={() => downloadReport(r.id, 'csv')} className="btn-primary flex items-center gap-1.5 text-xs py-1.5">
                    <Download size={12}/>CSV Export
                  </button>
                  <button onClick={() => downloadReport(r.id, 'json')} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5">
                    <Download size={12}/>JSON Export
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

