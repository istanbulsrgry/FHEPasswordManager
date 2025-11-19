"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";

// Zama SDK SSR'da çalışmıyor - dynamic import ile yükle
const PasswordManager = dynamic(
  () => import("@/components/password-manager").then((mod) => mod.PasswordManager),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="text-white">Loading...</div>
      </div>
    ),
  }
);

export default function Home() {
  useEffect(() => {
    // Polyfills'i client-side'da yükle
    if (typeof window !== 'undefined') {
      (window as any).global = window;
    }
  }, []);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <PasswordManager />
    </main>
  );
}

