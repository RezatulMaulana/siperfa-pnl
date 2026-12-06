import "server-only";

import {
  createClient as createSupabaseClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

const globalForSupabaseAdmin = globalThis as unknown as {
  supabaseAdminClient: SupabaseClient | undefined;
};

export function createAdminClient() {
  if (globalForSupabaseAdmin.supabaseAdminClient) {
    return globalForSupabaseAdmin.supabaseAdminClient;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error(
      "Konfigurasi Supabase Admin belum lengkap."
    );
  }

  const client = createSupabaseClient(
    supabaseUrl,
    supabaseSecretKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );

  globalForSupabaseAdmin.supabaseAdminClient = client;

  return client;
}
