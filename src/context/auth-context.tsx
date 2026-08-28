"use client";

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { User, Session, AuthChangeEvent } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export interface CodeSyncUser {
  id: string;
  email?: string;
  primaryEmailAddress?: {
    emailAddress?: string;
  };
  fullName?: string;
  imageUrl?: string;
  user_metadata?: Record<string, any>;
  supabaseUser: User;
}

interface AuthContextType {
  user: CodeSyncUser | null;
  rawUser: User | null;
  session: Session | null;
  isLoaded: boolean;
  isSignedIn: boolean;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createClient());
  const [session, setSession] = useState<Session | null>(null);
  const [rawUser, setRawUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const router = useRouter();

  const syncUserSession = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        setSession(null);
        setRawUser(null);
      } else {
        setSession(data.session);
        setRawUser(data.session?.user ?? null);
      }
    } catch {
      setSession(null);
      setRawUser(null);
    } finally {
      setIsLoaded(true);
    }
  }, [supabase]);

  useEffect(() => {
    syncUserSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, currentSession: Session | null) => {
        setSession(currentSession);
        setRawUser(currentSession?.user ?? null);
        setIsLoaded(true);

        if (event === "SIGNED_IN" || event === "USER_UPDATED") {
          // Trigger background sync with MongoDB User collection
          try {
            await fetch("/api/user/sync", { method: "POST" });
          } catch {
            // Ignore failure in offline/fallback dev mode
          }
        }

        if (event === "SIGNED_OUT") {
          router.refresh();
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, syncUserSession, router]);

  const getToken = useCallback(async (): Promise<string | null> => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        return data.session.access_token;
      }
      return null;
    } catch {
      return null;
    }
  }, [supabase]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Sign out error:", err);
    } finally {
      setSession(null);
      setRawUser(null);
      router.push("/sign-in");
    }
  }, [supabase, router]);

  const refreshSession = useCallback(async () => {
    await syncUserSession();
  }, [syncUserSession]);

  const enrichedUser = useMemo<CodeSyncUser | null>(() => {
    if (!rawUser) return null;

    const email = rawUser.email || "";
    const meta = rawUser.user_metadata || {};
    const fullName =
      meta.full_name ||
      meta.name ||
      [meta.first_name, meta.last_name].filter(Boolean).join(" ") ||
      email.split("@")[0] ||
      "Developer";

    const imageUrl = meta.avatar_url || meta.picture || "";

    return {
      id: rawUser.id,
      email,
      primaryEmailAddress: {
        emailAddress: email,
      },
      fullName,
      imageUrl,
      user_metadata: meta,
      supabaseUser: rawUser,
    };
  }, [rawUser]);

  const value = useMemo<AuthContextType>(
    () => ({
      user: enrichedUser,
      rawUser,
      session,
      isLoaded,
      isSignedIn: !!rawUser,
      getToken,
      signOut,
      refreshSession,
    }),
    [enrichedUser, rawUser, session, isLoaded, getToken, signOut, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return {
    isLoaded: context.isLoaded,
    isSignedIn: context.isSignedIn,
    userId: context.user?.id ?? null,
    sessionId: context.session?.access_token ?? null,
    getToken: context.getToken,
    signOut: context.signOut,
    refreshSession: context.refreshSession,
  };
}

export function useUser() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useUser must be used within an AuthProvider");
  }
  return {
    isLoaded: context.isLoaded,
    isSignedIn: context.isSignedIn,
    user: context.user,
  };
}
