import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CopressAI — Compressed Air Intelligence Platform | HCL',
  description: 'AI-Based Compressed-Air Energy Loss Detection & Optimization System',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

