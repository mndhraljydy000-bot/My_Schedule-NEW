let supabaseClientPromise: Promise<typeof import('./supabase').supabase> | null = null;

// Keep this key aligned with the Supabase project URL in supabase.ts.
// Supabase JS uses this default key for its persisted browser session.
const SUPABASE_AUTH_STORAGE_KEY = 'sb-dfxjrhsfkiphofotlkti-auth-token';

/**
 * Return true only when this browser has a persisted Supabase session.
 * If storage is unavailable, err on the side of restoring auth as before.
 */
export function hasStoredSupabaseSession(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    return window.localStorage.getItem(SUPABASE_AUTH_STORAGE_KEY) !== null;
  } catch {
    return true;
  }
}

/**
 * Load the Supabase client only when authentication or cloud sync needs it.
 * The cached promise prevents duplicate module/client initialization.
 */
export function getSupabaseClient(): Promise<typeof import('./supabase').supabase> {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('./supabase')
      .then(({ supabase }) => supabase)
      .catch((error: unknown) => {
        // Allow a later call to retry if the chunk could not be loaded.
        supabaseClientPromise = null;
        throw error;
      });
  }

  return supabaseClientPromise;
}
