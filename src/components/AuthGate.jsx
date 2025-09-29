import React from 'react';
import { useAuth } from '@/context/AuthContext';

export default function AuthGate({ children }) {
  const { bootstrapping } = useAuth();
  if (bootstrapping) {
    return (
      <div className="w-full h-screen grid place-items-center">
        <div className="text-sm opacity-70">Loading…</div>
      </div>
    );
  }
  return children;
}
