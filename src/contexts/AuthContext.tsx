/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  role: AppRole | null;
  isAdmin: boolean;
  isVerified: boolean;
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: AuthError | null; user: User | null }>;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ error: AuthError | null; user: User | null }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error: AuthError | null }>;
  resendVerification: (email: string) => Promise<{ error: AuthError | null }>;
  refreshRole: () => Promise<void>;
}

const DEFAULT_ROLE: AppRole = 'customer';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<AppRole | null>(null);

  const fetchRole = useCallback(async (userId: string | null | undefined) => {
    if (!userId) {
      setRole(null);
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Failed to fetch user role', error);
        setRole(null);
        return null;
      }

      if (data?.role) {
        setRole(data.role as AppRole);
        return data.role as AppRole;
      }

      setRole(DEFAULT_ROLE);
      return DEFAULT_ROLE;
    } catch (err) {
      console.error('Unexpected role lookup error', err);
      setRole(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!active) return;

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          await fetchRole(session.user.id);
        } else {
          setRole(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initialize();

    const { data } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!active) return;

        setLoading(true);
        setSession(nextSession);
        setUser(nextSession?.user ?? null);

        if (nextSession?.user) {
          await fetchRole(nextSession.user.id);
        } else {
          setRole(null);
        }

        if (active) {
          setLoading(false);
        }
      },
    );

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [fetchRole]);

  const triggerVerificationEmail = useCallback(async (email: string) => {
    if (!email) return;
    try {
      await fetch(`${import.meta.env.VITE_SUPABASE_FUNCTIONS_URL || ''}/resend-email-helper`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: email, subject: 'Verify your OSNW account', html: '<p>Please verify your account by clicking the link sent to your email.</p>' }),
      });
    } catch (err) {
      throw new Error('Unable to send verification email');
    }
  }, []);

  const signUp = async (email: string, password: string) => {
    const redirectUrl = `${window.location.origin}/verify`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    // If signup succeeded, call assign-role edge function to record default role
    try {
      const userId = data?.user?.id;
      if (userId) {
        await fetch(`${import.meta.env.VITE_SUPABASE_FUNCTIONS_URL || ''}/assign-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: userId, role: DEFAULT_ROLE }),
        });
      }
    } catch (e) {
      // ignore failures here; admin can set role later
      console.warn('assign-role invocation failed', e);
    }

    if (!error) {
      triggerVerificationEmail(email).catch((err) => {
        console.warn('send-verification-email failed', err);
      });
    }

    return { error, user: data?.user ?? null };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (data?.user) {
      await fetchRole(data.user.id);
    }

    return { error, user: data?.user ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
  };

  const sendPasswordReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth?type=recovery`,
    });

    return { error };
  };

  const resendVerification = async (email: string) => {
    try {
      await triggerVerificationEmail(email);
      return { error: null };
    } catch (err) {
      return {
        error: {
          message: err instanceof Error ? err.message : 'Unable to resend verification email',
          name: 'ResendVerificationError',
        } as AuthError,
      };
    }
  };

  const refreshRole = useCallback(async () => {
    await fetchRole(user?.id ?? null);
  }, [user?.id, fetchRole]);

  const isVerified = Boolean(user?.email_confirmed_at);
  const isAdmin = role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        role,
        isAdmin,
        isVerified,
        signUp,
        signIn,
        signOut,
        sendPasswordReset,
        resendVerification,
        refreshRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
