import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';
import { browser } from 'wxt/browser';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let cachedClient: SupabaseClient | null = null;

function hasExtensionStorage(): boolean {
  return typeof browser !== 'undefined' && Boolean(browser?.storage?.local);
}

/**
 * Persists Supabase Auth sessions in browser.storage.local for MV3 extensions,
 * falling back to localStorage in standard web/test environments.
 */
const extensionAuthStorage: SupportedStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (hasExtensionStorage()) {
        const result = await browser.storage.local.get(key);
        const value = result[key];
        return typeof value === 'string' ? value : null;
      }
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      if (hasExtensionStorage()) {
        await browser.storage.local.set({ [key]: value });
        return;
      }
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // Ignore storage write failures in restricted contexts
    }
  },
  async removeItem(key: string): Promise<void> {
    try {
      if (hasExtensionStorage()) {
        await browser.storage.local.remove(key);
        return;
      }
      globalThis.localStorage?.removeItem(key);
    } catch {
      // Ignore storage delete failures in restricted contexts
    }
  },
};

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        storage: extensionAuthStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}
