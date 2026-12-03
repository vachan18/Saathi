import {
  createClient,
  REALTIME_SUBSCRIBE_STATES,
  type SupabaseClient,
} from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';

export { REALTIME_SUBSCRIBE_STATES };
export type TypedSupabaseClient = SupabaseClient<Database>;

export interface SupabaseConfig {
  readonly url: string;
  readonly anonKey: string;
}

function decodeJwtRole(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const parsed = JSON.parse(json) as { readonly role?: unknown };
    return typeof parsed.role === 'string' ? parsed.role : null;
  } catch {
    return null;
  }
}

export function readSupabaseConfig(
  env: Record<string, unknown> = import.meta.env
): SupabaseConfig | null {
  const rawUrl = env.VITE_SUPABASE_URL;
  const rawAnonKey = env.VITE_SUPABASE_ANON_KEY;

  if (
    typeof rawUrl !== 'string' ||
    typeof rawAnonKey !== 'string' ||
    !rawUrl.trim() ||
    !rawAnonKey.trim()
  ) {
    return null;
  }

  const anonKey = rawAnonKey.trim();
  const jwtRole = decodeJwtRole(anonKey);
  if (jwtRole === 'service_role') {
    throw new Error(
      'SECURITY VIOLATION: Supabase service_role key must never be used in frontend VITE_* configuration.'
    );
  }

  return {
    url: rawUrl.trim(),
    anonKey,
  };
}

let cachedClient: TypedSupabaseClient | null = null;

export function getSupabaseClient(): TypedSupabaseClient | null {
  if (cachedClient) {
    return cachedClient;
  }
  const config = readSupabaseConfig();
  if (!config) {
    return null;
  }

  cachedClient = createClient<Database>(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });

  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return readSupabaseConfig() !== null;
}
