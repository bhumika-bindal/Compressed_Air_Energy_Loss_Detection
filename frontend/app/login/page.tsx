'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../services/api';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const path = isRegister ? '/auth/register' : '/auth/login';
      const body = isRegister ? { email, password, full_name: fullName } : { email, password };
      const res = await api.post(path, body);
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

        <div className="card p-8">
          <form onSubmit={handleLogin} className="space-y-5">
            {isRegister && (
              <div>
                <label className="block text-sm text-gray-300 mb-1 font-medium">Full Name</label>
                <input
                  type="text"
                  className="input w-full"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                  maxLength={120}
                  autoComplete="name"
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-gray-300 mb-1 font-medium">Email Address</label>
              <input
                type="email"
                className="input w-full"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
                autoComplete="email"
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
                minLength={isRegister ? 12 : undefined}
                maxLength={128}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
              {isRegister && <p className="text-xs text-gray-500 mt-1">Use at least 12 characters. New accounts are assigned the Operator role.</p>}
            </div>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
                ⚠️ {error}
              </div>
            )}
            <button type="submit" className="btn-primary w-full py-3 text-base" disabled={loading}>
              {loading ? 'Please wait…' : isRegister ? 'Create Account' : 'Sign In to Platform'}
            </button>
          </form>
        </div>
        <button
          type="button"
          onClick={() => { setIsRegister(!isRegister); setError(''); }}
          className="w-full text-center text-sm text-blue-400 hover:text-blue-300 mt-4"
        >
          {isRegister ? 'Already have an account? Sign in' : 'First time here? Create an account'}
        </button>

        <p className="text-center text-gray-500 text-xs mt-6">
          © 2026 HCL Industry-Academia Initiative · Compressed Air Intelligence System
        </p>
      </div>
    </div>
  );
}

