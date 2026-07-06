import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type UserRole = "counter" | "karigar";

export interface AuthUser {
  username: string;
  role: UserRole;
  token?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (
    username: string,
    password: string,
    role: UserRole,
    javaUrl: string
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AUTH_KEY = "@vanya/auth_user";

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(AUTH_KEY)
      .then((val) => {
        if (val) setUser(JSON.parse(val));
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (
    username: string,
    password: string,
    role: UserRole,
    javaUrl: string
  ) => {
    if (!username.trim() || !password.trim()) {
      throw new Error("Username and password are required.");
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    let res;
    try {
      res = await fetch(`${javaUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, role }),
        signal: controller.signal,
      });
    } catch (e) {
      const err = e as Error;
      if (err?.name === "AbortError" || err?.message?.includes("abort")) {
        throw new Error("Connection timed out. Make sure the backend server is running and the URL is correct in Settings.");
      }
      throw new Error("Network error. Check server connection in Settings.");
    } finally {
      clearTimeout(timeoutId);
    }

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Login failed (HTTP ${res.status})`);
    }

    const data = await res.json();
    const authToken = data.token ?? data.accessToken ?? data.access_token;

    const authUser: AuthUser = { username: data.username || username.trim(), role: data.role || role, token: authToken };
    setUser(authUser);
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(authUser));
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem(AUTH_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
