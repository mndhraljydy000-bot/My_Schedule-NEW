let supabaseClientPromise: Promise<typeof import('./supabase').supabase> | null = null;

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
