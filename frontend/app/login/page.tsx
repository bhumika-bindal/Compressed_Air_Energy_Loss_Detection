'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../services/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@hcl-energy.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('cai_token', res.data.token);
        localStorage.setItem('cai_user', JSON.stringify(res.data.user));
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Check credentials.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">CA</span>
            </div>
            <div>
              <div className="text-white font-bold text-xl">CopressAI</div>
              <div className="text-gray-400 text-xs">HCL Industry-Academia Initiative</div>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mt-2">Sign in to your account</h1>
          <p className="text-gray-400 text-sm mt-1">AI-Based Compressed-Air Energy Loss Detection Platform</p>
        </div>

        {/* Demo credentials hint */}
        <div className="bg-blue-900/30 border border-blue-800/50 rounded-xl p-4 mb-6 text-sm">
          <p className="text-blue-300 font-semibold mb-2">🔑 Demo Credentials</p>
          <div className="text-blue-200 space-y-1">
            <p><span className="text-gray-400">Email:</span> admin@hcl-energy.com</p>
            <p><span className="text-gray-400">Password:</span> admin123</p>
          </div>
        </div>

        {/* Login Form */}
        <div className="card p-8">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm text-gray-300 mb-1 font-medium">Email Address</label>
              <input
                type="email"
                className="input w-full"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1 font-medium">Password</label>
              <input
                type="password"
                className="input w-full"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
            </div>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
                ⚠️ {error}
              </div>
            )}
            <button type="submit" className="btn-primary w-full py-3 text-base" disabled={loading}>
              {loading ? 'Authenticating…' : 'Sign In to Platform'}
            </button>
          </form>
        </div>

        <p className="text-center text-gray-500 text-xs mt-6">
          © 2026 HCL Industry-Academia Initiative · Compressed Air Intelligence System
        </p>
      </div>
    </div>
  );
}

