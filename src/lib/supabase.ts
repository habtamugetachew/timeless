import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const isAllowedSupabaseUrl = (value: string | undefined) => {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]'))
    );
  } catch {
    return false;
  }
};

export const supabaseConfigurationMessage = !supabaseKey
  ? 'Account services are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.'
  : !isAllowedSupabaseUrl(supabaseUrl)
    ? 'VITE_SUPABASE_URL must be a valid HTTPS Supabase project URL (HTTP is allowed for localhost development).'
    : 'Account services are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.';

export const supabase = (() => {
  if (!supabaseUrl || !supabaseKey || !isAllowedSupabaseUrl(supabaseUrl)) return null;
  return createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
        persistSession: true,
      },
    })
})();

export const isSupabaseConfigured = Boolean(supabase);

export function requireSupabase() {
  if (!supabase) {
    throw new Error(supabaseConfigurationMessage);
  }
  return supabase;
}
