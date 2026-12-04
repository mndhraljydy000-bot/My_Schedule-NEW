import { createContext, useContext, useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, hasStoredSupabaseSession } from '../lib/supabase-loader';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start with the same value the server rendered; restore the real
  // session after the first render to keep hydration markup identical
  const [session, setSession] = useState<Session | null>(null);
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);
  const authEventVersionRef = useRef(0);

  const attachAuthListener = useCallback((supabase: Awaited<ReturnType<typeof getSupabaseClient>>) => {
    if (subscriptionRef.current) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventVersionRef.current += 1;
      setSession(nextSession);
    });
    subscriptionRef.current = subscription;
  }, []);

  useEffect(() => {
    let active = true;

    // Anonymous visitors have no session to restore, so keep the Supabase
    // client out of their initial request path. signIn/signUp load it on demand.
    if (!hasStoredSupabaseSession()) {
      return () => {
        active = false;
      };
    }

    void getSupabaseClient()
      .then((supabase) => {
        if (!active) return;

        // Subscribe before reading the stored session. If an auth event arrives
        // while getSession() is pending, its newer state must win.
        const startingAuthEventVersion = authEventVersionRef.current;
        attachAuthListener(supabase);

        void supabase.auth.getSession()
          .then(({ data }) => {
            if (active && authEventVersionRef.current === startingAuthEventVersion) {
              setSession(data.session);
            }
          })
          .catch((error: unknown) => {
            if (active) console.error('[auth] Session restoration failed', error);
          });
      })
      .catch((error: unknown) => {
        // The loader clears a failed import promise, so a later user action can retry.
        if (active) console.error('[auth] Supabase initialization failed', error);
      });

    return () => {
      active = false;
      subscriptionRef.current?.unsubscribe();
      subscriptionRef.current = null;
    };
  }, [attachAuthListener]);

  const signIn = async (email: string, password: string): Promise<string | null> => {
    try {
      const supabase = await getSupabaseClient();
      attachAuthListener(supabase);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      if (data.session) setSession(data.session);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Authentication service unavailable';
    }
  };

  const signUp = async (email: string, password: string): Promise<string | null> => {
    try {
      const supabase = await getSupabaseClient();
      attachAuthListener(supabase);
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return error.message;
      if (data.session) setSession(data.session);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Authentication service unavailable';
    }
  };

  const signOut = async () => {
    try {
      const supabase = await getSupabaseClient();
      attachAuthListener(supabase);
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('[auth] Sign-out failed', error);
        return;
      }
      setSession(null);
    } catch (error) {
      console.error('[auth] Sign-out could not reach Supabase', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, session, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}