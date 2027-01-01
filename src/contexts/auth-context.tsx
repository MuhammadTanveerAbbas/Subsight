"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import { logError } from "@/lib/error-logger";

interface User {
  id: string;
  email: string;
  emailConfirmed: boolean;
  name: string | null;
}

interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  subscription_tier: "free" | "pro" | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  updateProfile: (updates: {
    full_name?: string;
    avatar_url?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, subscription_tier, stripe_customer_id, stripe_subscription_id, subscription_status, current_period_end, created_at, updated_at",
        )
        .eq("id", userId)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      if (data) {
        setProfile(data);
        return data as Profile;
      }
      return null;
    } catch (error) {
      const err = error as { message?: string; code?: string };
      if (err?.message || err?.code) {
        logError(error, { context: "fetchProfile", userId });
      }
      return null;
    }
  }, [supabase]);

  useEffect(() => {
    let isMounted = true;
    let sessionChecked = false;

    // Listen for auth changes first to avoid missing events during init
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email!, emailConfirmed: !!session.user.email_confirmed_at, name: (session.user.user_metadata?.full_name as string) || null });
        await fetchProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    // Then check active session to hydrate initial state
    const initSession = async () => {
      if (!isMounted || sessionChecked) return;
      sessionChecked = true;

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!isMounted) return;

        if (user) {
          setUser({ id: user.id, email: user.email!, emailConfirmed: !!user.email_confirmed_at, name: (user.user_metadata?.full_name as string) || null });
          await fetchProfile(user.id);
        }
      } catch (error) {
        if ((error as { message?: string; code?: string })?.message || (error as { message?: string; code?: string })?.code) {
          logError(error, { context: "initSession" });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initSession();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);


  const refreshProfile = async (): Promise<Profile | null> => {
    try {
      const {
        data: { user: current },
      } = await supabase.auth.getUser();
      if (!current) return null;
      return await fetchProfile(current.id);
    } catch (error) {
      logError(error, { context: "refreshProfile" });
      return null;
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Account created successfully! Please check your email to verify.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Sign Up Error",
        description: errorMessage(error),
      });
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Signed in successfully!",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Sign In Error",
        description: errorMessage(error),
      });
      throw error;
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setUser(null);
      setProfile(null);

      toast({
        title: "Success",
        description: "Signed out successfully!",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Sign Out Error",
        description: errorMessage(error),
      });
    }
  };

  const deleteAccount = async () => {
    try {
      const res = await fetch("/api/auth/delete-account", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete account");

      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);

      toast({
        title: "Account Deleted",
        description: "Your account has been permanently deleted.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Delete Account Error",
        description: errorMessage(error),
      });
      throw error;
    }
  };

  const updateProfile = async (updates: {
    full_name?: string;
    avatar_url?: string;
  }) => {
    try {
      if (!user) throw new Error("No user logged in");

      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id);

      if (error) throw error;

      await fetchProfile(user.id);

      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update Error",
        description: errorMessage(error),
      });
      throw error;
    }
  };

  const value = {
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    deleteAccount,
    refreshProfile,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
