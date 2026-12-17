'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard, Wind, Cpu, Activity, Search,
  AlertTriangle, Zap, DollarSign, Brain, BellRing,
  FileText, Settings, LogOut, ChevronRight, Menu, X
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Overview Dashboard' },
  { href: '/compressors', icon: Cpu, label: 'Compressor Management' },
  { href: '/zones', icon: Wind, label: 'Monitoring Zones' },
  { href: '/simulation', icon: Activity, label: 'Live Sensor Monitoring' },
  { href: '/detection', icon: Search, label: 'Leak Detection (AI)' },
  { href: '/energy', icon: Zap, label: 'Energy Loss Analytics' },
  { href: '/financial', icon: DollarSign, label: 'Financial Impact & ROI' },
  { href: '/recommendations', icon: Brain, label: 'AI Recommendations' },
  { href: '/alerts', icon: BellRing, label: 'Alert Management' },
  { href: '/reports', icon: FileText, label: 'Reports & Export' },
  { href: '/settings', icon: Settings, label: 'System Settings' },
];

export default function Sidebar({
  mobileOpen = false,
  onNavigate = () => {}
}: {
  mobileOpen?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const u = localStorage.getItem('cai_user');
    if (u) setUser(JSON.parse(u));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cai_token');
    localStorage.removeItem('cai_user');
    router.push('/login');
  };

  return (
    <aside className={`fixed inset-y-0 left-0 z-50 h-screen flex-col bg-gray-900 border-r border-gray-800 transition-all duration-300 md:relative md:z-auto ${mobileOpen ? 'flex' : 'hidden md:flex'} ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-800">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">CA</span>
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <div className="text-white font-bold text-sm truncate">CopressAI</div>
            <div className="text-gray-500 text-xs truncate">Industrial Intelligence</div>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="ml-auto text-gray-500 hover:text-gray-300 flex-shrink-0">
          {collapsed ? <ChevronRight size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link key={item.href} href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 text-sm transition-all duration-150 ${
                active
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              }`}
            >
              <item.icon size={18} className="flex-shrink-0" />
              {!collapsed && <span className="truncate font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User profile */}
      <div className="px-3 py-3 border-t border-gray-800">
        {user && !collapsed && (
          <div className="flex items-center gap-2 px-2 py-2 rounded-lg bg-gray-800/50 mb-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 text-xs font-bold text-white">
              {user.full_name?.[0] || 'U'}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold text-gray-200 truncate">{user.full_name}</div>
              <div className="text-xs text-gray-500 truncate">{user.role?.replace('_', ' ')}</div>
            </div>
          </div>
        )}
        <button onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
          <LogOut size={16} />
          {!collapsed && 'Sign Out'}
        </button>
      </div>
    </aside>
  );
}

