import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, currentUser, loading } = useAuth();
  const location = useLocation();

  // Tunggu inisialisasi state sesi dari Firebase Auth agar tidak terjadi redirect prematur saat refresh
  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-stone-500 font-medium">Memverifikasi sesi akun...</p>
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    // Arahkan ke halaman masuk dengan mengingat halaman tujuan semula
    return <Navigate to="/masuk" state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : null;
};
