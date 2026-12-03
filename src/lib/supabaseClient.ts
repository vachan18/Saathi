import {
  createClient,
  REALTIME_SUBSCRIBE_STATES,
  type SupabaseClient,
} from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  readSupabaseConfig,
  type SupabaseConfig,
} from '@/lib/supabaseConfig';
import type { Database } from '@/types/supabase';

export {
  isSupabaseConfigured,
  readSupabaseConfig,
  REALTIME_SUBSCRIBE_STATES,
  type SupabaseConfig,
};
export type TypedSupabaseClient = SupabaseClient<Database>;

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
