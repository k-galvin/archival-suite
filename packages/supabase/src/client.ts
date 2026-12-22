import { createClient, SupabaseClient, Session } from '@supabase/supabase-js';

export const DEFAULT_SUPABASE_URL = 'https://oaqzbymmhusbhvscfcrp.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_Y8hY9if-e5PdwcmCKALzsQ_bzUpYVHp';

const getEnvOrStorage = (envKey: string, storageKey: string, fallback: string): string => {
  try {
    const envVal = (import.meta.env as Record<string, string | undefined>)?.[envKey];
    if (envVal) return envVal;
  } catch {
    // non-vite context
  }
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null;
    if (stored) return stored;
  } catch {
    // storage unavailable
  }
  return fallback;
};

export const getSupabaseConfig = () => {
  const url = getEnvOrStorage('VITE_SUPABASE_URL', 'archival_supabase_url', DEFAULT_SUPABASE_URL);
  const anonKey = getEnvOrStorage(
    'VITE_SUPABASE_ANON_KEY',
    'archival_supabase_anon_key',
    DEFAULT_SUPABASE_ANON_KEY
  );
  return { url, anonKey, isConfigured: Boolean(url && anonKey) };
};

let singletonClient: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;
  if (!singletonClient) {
    singletonClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return singletonClient;
};

export const getAuthSession = async (): Promise<Session | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session;
};

export const getAuthenticatedClient = async (): Promise<SupabaseClient | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error || !data.session) return null;
  return client;
};

export const signInWithEmailPassword = async (
  email: string,
  password: string
): Promise<{ session: Session | null; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) return { session: null, error: 'Supabase client is not configured.' };
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { session: null, error: error.message };
  return { session: data.session };
};

export const signOutSupabase = async (): Promise<void> => {
  const client = getSupabaseClient();
  if (client) {
    await client.auth.signOut();
  }
  clearAllLocalCaches();
};

/**
 * Wipes cached personal data from localStorage, sessionStorage, and IndexedDB on sign-out.
 */
export const clearAllLocalCaches = (): void => {
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('archival_') || k.startsWith('mise_') || k.startsWith('closet_'))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // ignore
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch {
    // ignore
  }
  try {
    if (typeof indexedDB !== 'undefined') {
      ['archival_closet_db', 'archival-beauty-v1', 'archival_travel_db', 'archival_books_db', 'archival_cinema_db'].forEach(
        (name) => {
          try {
            indexedDB.deleteDatabase(name);
          } catch {
            // ignore
          }
        }
      );
    }
  } catch {
    // ignore
  }
};

export const onAuthStateChange = (
  callback: (session: Session | null) => void
): (() => void) => {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => {
    data.subscription.unsubscribe();
  };
};
