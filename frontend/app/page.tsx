'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const token = localStorage.getItem('cai_token');
    router.replace(token ? '/dashboard' : '/login');
  }, [router]);
  return (
    <div className="flex items-center justify-center h-screen bg-gray-950">
      <div className="text-blue-400 text-sm animate-pulse">Initializing CopressAI Platform…</div>
    </div>
  );
}

