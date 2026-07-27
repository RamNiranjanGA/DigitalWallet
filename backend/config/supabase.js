import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
  console.warn('Warning: Supabase credentials are not fully configured in environment variables.');
}

/**
 * Creates a Supabase client scoped to a user's request context using their JWT.
 * This client will be subject to Supabase Row Level Security (RLS) policies.
 */
export const getSupabaseClient = (authHeaderToken = null) => {
  const options = authHeaderToken
    ? {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          headers: {
            Authorization: authHeaderToken.startsWith('Bearer ')
              ? authHeaderToken
              : `Bearer ${authHeaderToken}`,
          },
        },
      }
    : {
        auth: {
          persistSession: false,
        },
      };

  return createClient(supabaseUrl, supabaseAnonKey, options);
};

/**
 * Admin client utilizing the service_role key to bypass RLS policies.
 * Used for system-triggered balance updates and P2P transfers.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
