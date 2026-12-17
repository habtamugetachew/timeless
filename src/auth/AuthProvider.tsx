import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, requireSupabase, supabaseConfigurationMessage, supabase } from '../lib/supabase';
import { useUserDataStore } from '../store/useUserDataStore';
import { AuthContext, type AuthContextValue } from './AuthContext';

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    let hadSession = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession);
        if (_event === 'SIGNED_OUT' && hadSession) {
          setAuthError('Your account session ended. Sign in again to continue.');
        } else if (nextSession) {
          setAuthError(null);
        }
        hadSession = Boolean(nextSession);
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthError(error.message);
        } else {
          setSession(data.session);
          hadSession = Boolean(data.session);
        }
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAuthError(error instanceof Error ? error.message : 'Unable to restore your session.');
        setLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const signOut = useCallback(async () => {
    try {
      const { error } = await requireSupabase().auth.signOut();
      if (error) throw error;
      setSession(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign out failed. Please try again.';
      setAuthError(message);
      throw new Error(message, { cause: error });
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      authError,
      configurationError: isSupabaseConfigured ? null : supabaseConfigurationMessage,
      clearAuthError,
      signOut,
    }),
    [session, loading, authError, clearAuthError, signOut]
  );

  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (userId) {
      void useUserDataStore.getState().loadAccount(userId);
    } else {
      useUserDataStore.getState().clearAccount();
    }
  }, [userId]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
