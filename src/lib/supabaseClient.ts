import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const supabaseAnonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"] as
  string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect to Supabase.",
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

/** Recovery must never replace an ordinary session in the browser's shared auth store. */
export function createRecoveryClient() {
  return createClient<Database>(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      storageKey: "pindi-password-recovery",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
