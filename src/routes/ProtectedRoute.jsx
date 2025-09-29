// src/routes/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, bootstrapping } = useAuth();
  const location = useLocation();

  if (bootstrapping) {
    return (
      <div className="w-full h-screen grid place-items-center">
        <div className="text-sm opacity-70">Loading…</div>
      </div>
    );
  }

  return user
    ? children
    : <Navigate to="/login" replace state={{ from: location }} />;
}
