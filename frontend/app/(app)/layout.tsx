'use client';
import Sidebar from '../../components/Sidebar';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('cai_token');
    if (!token) { router.replace('/login'); return; }
    setReady(true);
  }, [router]);

  useEffect(() => {
    const showError = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string }>).detail;
      setApiError(detail?.message || 'The API request failed.');
    };
    window.addEventListener('copressai-api-error', showError);
    return () => window.removeEventListener('copressai-api-error', showError);
  }, []);

  if (!ready) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-blue-400 animate-pulse text-sm">Loading platform…</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950">
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}
      <Sidebar mobileOpen={mobileNavOpen} onNavigate={() => setMobileNavOpen(false)} />
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-800 bg-gray-950/95 px-4 py-3 md:hidden">
          <button type="button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)} className="text-gray-300">
            <Menu size={20} />
          </button>
          <span className="text-sm font-semibold text-white">CopressAI</span>
        </div>
        {apiError && (
          <div role="alert" className="sticky top-0 z-40 flex items-start justify-between gap-4 border-b border-red-500/30 bg-red-950 px-5 py-3 text-sm text-red-200">
            <span>API error: {apiError}</span>
            <button type="button" aria-label="Dismiss API error" onClick={() => setApiError(null)} className="text-red-200 hover:text-white">
              <X size={16} />
            </button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

