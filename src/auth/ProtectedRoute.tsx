import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { useAuth } from './useAuth';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { isSupabaseConfigured, supabaseConfigurationMessage } from '../lib/supabase';

export const ProtectedRoute: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { user, loading, authError } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen label="Restoring your account session" />;

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <LockKeyhole className="mx-auto h-8 w-8 text-[#D8B46A]" />
        <h1 className="mt-5 font-display text-3xl text-[#E8DDC6]">Account Services Unavailable</h1>
        <p className="mt-4 text-sm leading-relaxed text-[#E8DDC6]/70">{supabaseConfigurationMessage}</p>
        <Link
          to="/"
          className="mt-7 inline-flex border border-[#D8B46A]/45 px-5 py-3 text-xs uppercase tracking-[0.18em] text-[#E8DDC6] hover:border-[#D8B46A] hover:text-[#D8B46A]"
        >
          Return Home
        </Link>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location, authError }} />;
  }
  if (!user.email_confirmed_at && location.pathname !== '/verify-email') {
    return <Navigate to="/verify-email" replace state={{ email: user.email }} />;
  }

  return <>{children}</>;
};
