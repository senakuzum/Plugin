import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../utils/supabase/client';

export interface AuthActionResult {
  user: User | null;
  requiresEmailConfirmation: boolean;
  error?: string;
}

export async function getVerifiedAuthUser(): Promise<User | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  return data.user;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      requiresEmailConfirmation: false,
      error: 'Supabase is not configured.',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return {
      user: null,
      requiresEmailConfirmation: false,
      error: error.message,
    };
  }

  return {
    user: data.user,
    requiresEmailConfirmation: false,
  };
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      requiresEmailConfirmation: false,
      error: 'Supabase is not configured.',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) {
    return {
      user: null,
      requiresEmailConfirmation: false,
      error: error.message,
    };
  }

  return {
    user: data.user,
    requiresEmailConfirmation: Boolean(data.user && !data.session),
  };
}

export async function signOutAuth(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export function subscribeAuthState(
  handler: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(handler);
  return () => {
    data.subscription.unsubscribe();
  };
}
