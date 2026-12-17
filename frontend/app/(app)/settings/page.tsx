'use client';
import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Settings, Save } from 'lucide-react';

const SETTING_META: Record<string, { label: string; desc: string; unit: string }> = {
  electricity_tariff_inr: { label: 'Electricity Tariff', desc: 'Industrial power rate used in financial loss calculations', unit: '₹/kWh' },
  co2_emission_factor_kg: { label: 'CO₂ Emission Factor', desc: 'Indian grid average carbon intensity', unit: 'kg CO₂/kWh' },
  compressor_default_sec: { label: 'Default Specific Energy Consumption (SEC)', desc: 'kWh consumed per cubic meter of compressed air', unit: 'kWh/m³' },
  alert_cooldown_mins: { label: 'Alert Cooldown Period', desc: 'Minimum minutes between repeated alerts for the same zone', unit: 'minutes' },
  simulation_interval_ms: { label: 'Simulation Interval', desc: 'Telemetry generation period for the IoT simulator', unit: 'milliseconds' },
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    api.get('/settings').then(res => { if (res.data.success) setSettings(res.data.data); });
  }, []);

  const handleSave = async (key: string) => {
    setSaving(key);
    try {
      await api.put(`/settings/${key}`, { value: settings[key] });
      setSaved(key);
      setTimeout(() => setSaved(null), 2000);
    } catch (e) {}
    finally { setSaving(null); }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">System Settings</h1>
        <p className="text-gray-400 text-sm mt-1">Configure energy calculation parameters, tariffs, and simulation behaviour</p>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 mb-5">
          <Settings size={16} className="text-blue-400"/>
          <h3 className="text-sm font-semibold text-white">Calculation & Simulation Parameters</h3>
        </div>
        <div className="space-y-5">
          {Object.entries(settings).map(([key, value]) => {
            const meta = SETTING_META[key];
            if (!meta) return null;
            return (
              <div key={key} className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                <div className="flex-1">
                  <label className="text-sm font-medium text-gray-200">{meta.label}</label>
                  <p className="text-xs text-gray-500 mt-0.5">{meta.desc}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={key === 'electricity_tariff_inr' || key === 'co2_emission_factor_kg' ? '0' : key === 'compressor_default_sec' ? '0.0001' : '1'}
                    step={key === 'simulation_interval_ms' || key === 'alert_cooldown_mins' ? '1' : key === 'compressor_default_sec' ? '0.0001' : '0.01'}
                    className="input w-36 text-right font-mono"
                    value={value}
                    onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                  />
                  <span className="text-xs text-gray-500 w-20">{meta.unit}</span>
                  <button onClick={() => handleSave(key)} className={`btn-primary text-xs py-1.5 px-3 flex items-center gap-1 ${saving === key ? 'opacity-60' : ''}`} disabled={saving === key}>
                    <Save size={12}/>{saved === key ? 'Saved!' : saving === key ? '…' : 'Save'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tech info card */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-white mb-4">System Information</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Project', 'AI-Based Compressed-Air Energy Loss Detection & Optimization System'],
            ['Version', '1.0.0 · HCL Industry-Academia 2026'],
            ['Frontend', 'Next.js 15 · React 18 · TypeScript · Tailwind CSS · Recharts'],
            ['Backend', 'Node.js · Express.js · REST API · JWT Authentication'],
            ['AI Engine', 'Python · FastAPI · Isolation Forest + Random Forest'],
            ['Database', 'MySQL 8.0 or volatile in-memory demo storage'],
            ['Data Source', 'Synthetic IoT simulation — not connected to physical hardware'],
            ['Model evaluation', 'Synthetic held-out test data only; see ML documentation for limitations'],
          ].map(([k, v]) => (
            <div key={k} className="py-2 border-b border-gray-800/50">
              <div className="text-xs text-gray-500">{k}</div>
              <div className="text-sm text-gray-200 mt-0.5">{v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

