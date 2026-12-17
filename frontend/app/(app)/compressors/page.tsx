'use client';
import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Plus, Edit2, Trash2, Search, RefreshCw } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  RUNNING: 'badge-healthy', STANDBY: 'badge-info', MAINTENANCE: 'badge-warning', OFFLINE: 'badge-critical'
};

export default function CompressorsPage() {
  const [compressors, setCompressors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState({ code: '', name: '', location: '', rated_capacity_cfm: '', operating_pressure_bar: '7.0', power_rating_kw: '', specific_energy_sec: '0.12', status: 'RUNNING' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/compressors');
      setCompressors(res.data.data || []);
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = compressors.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.code?.toLowerCase().includes(search.toLowerCase()) ||
    c.location?.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditItem(null);
    setForm({ code: '', name: '', location: '', rated_capacity_cfm: '', operating_pressure_bar: '7.0', power_rating_kw: '', specific_energy_sec: '0.12', status: 'RUNNING' });
    setShowModal(true);
  };

  const openEdit = (c: any) => {
    setEditItem(c);
    setForm({ code: c.code, name: c.name, location: c.location, rated_capacity_cfm: String(c.rated_capacity_cfm), operating_pressure_bar: String(c.operating_pressure_bar), power_rating_kw: String(c.power_rating_kw), specific_energy_sec: String(c.specific_energy_sec), status: c.status });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        await api.put(`/compressors/${editItem.id}`, form);
      } else {
        await api.post('/compressors', form);
      }
      setShowModal(false); fetchData();
    } catch (err: any) { alert(err.response?.data?.message || 'Error saving.'); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this compressor?')) return;
    try { await api.delete(`/compressors/${id}`); fetchData(); } catch (e) {}
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Compressor Management</h1>
          <p className="text-gray-400 text-sm mt-1">{compressors.length} industrial compressors registered</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} className="btn-secondary"><RefreshCw size={15} /></button>
          <button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus size={15} />Add Compressor</button>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input className="input w-full pl-9" placeholder="Search by name, code, location…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-gray-800/50">
            <tr>
              {['Code', 'Name', 'Location', 'Capacity (CFM)', 'Power (kW)', 'Pressure (bar)', 'Status', 'Zones', 'Actions'].map(h => (
                <th key={h} className="table-header px-4 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="table-cell px-4 text-center text-gray-500">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={9} className="table-cell px-4 text-center text-gray-500">No compressors found.</td></tr>
            ) : filtered.map(c => (
              <tr key={c.id} className="hover:bg-gray-800/30 transition-colors">
                <td className="table-cell px-4"><span className="font-mono text-blue-400 text-xs">{c.code}</span></td>
                <td className="table-cell px-4 font-medium">{c.name}</td>
                <td className="table-cell px-4 text-gray-400 text-xs">{c.location}</td>
                <td className="table-cell px-4">{c.rated_capacity_cfm}</td>
                <td className="table-cell px-4">{c.power_rating_kw}</td>
                <td className="table-cell px-4">{c.operating_pressure_bar}</td>
                <td className="table-cell px-4"><span className={STATUS_COLORS[c.status] || 'badge-info'}>{c.status}</span></td>
                <td className="table-cell px-4">{c.connected_zones_count || 0}</td>
                <td className="table-cell px-4">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(c)} className="text-blue-400 hover:text-blue-300"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(c.id)} className="text-red-400 hover:text-red-300"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="card p-6 w-full max-w-lg">
            <h2 className="text-lg font-bold text-white mb-4">{editItem ? 'Edit Compressor' : 'Add New Compressor'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-400">Code *</label><input className="input w-full mt-1" value={form.code} onChange={e => setForm(f => ({...f, code: e.target.value}))} required placeholder="CMP-06" /></div>
                <div><label className="text-xs text-gray-400">Status</label>
                  <select className="input w-full mt-1" value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))}>
                    {['RUNNING','STANDBY','MAINTENANCE','OFFLINE'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="text-xs text-gray-400">Name *</label><input className="input w-full mt-1" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} required placeholder="Atlas Copco GA 55" /></div>
              <div><label className="text-xs text-gray-400">Location</label><input className="input w-full mt-1" value={form.location} onChange={e => setForm(f => ({...f, location: e.target.value}))} placeholder="Compressor Bay A" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="text-xs text-gray-400">Capacity (CFM)</label><input type="number" className="input w-full mt-1" value={form.rated_capacity_cfm} onChange={e => setForm(f => ({...f, rated_capacity_cfm: e.target.value}))} required /></div>
                <div><label className="text-xs text-gray-400">Power (kW)</label><input type="number" className="input w-full mt-1" value={form.power_rating_kw} onChange={e => setForm(f => ({...f, power_rating_kw: e.target.value}))} required /></div>
                <div><label className="text-xs text-gray-400">Pressure (bar)</label><input type="number" step="0.1" className="input w-full mt-1" value={form.operating_pressure_bar} onChange={e => setForm(f => ({...f, operating_pressure_bar: e.target.value}))} required /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">{editItem ? 'Update' : 'Create Compressor'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

