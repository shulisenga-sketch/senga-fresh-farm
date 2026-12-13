import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AdminUser, ApiResponse } from "@/types";
import { api, authToken, getApiError } from "@/lib/api";

interface LoginResponse {
  token: string;
  expires_at: string;
  user: AdminUser;
}

interface AuthContextType {
  user: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(Boolean(authToken.get()));

  useEffect(() => {
    const token = authToken.get();
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    api
      .get<ApiResponse<AdminUser>>("/admin/auth/me")
      .then((response) => {
        if (active) setUser(response.data.data);
      })
      .catch(() => {
        authToken.clear();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handler = () => {
      authToken.clear();
      setUser(null);
    };
    window.addEventListener("sff-auth-expired", handler);
    return () => window.removeEventListener("sff-auth-expired", handler);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await api.post<ApiResponse<LoginResponse>>("/admin/auth/login", {
        email,
        password,
      });
      authToken.set(response.data.data.token);
      setUser(response.data.data.user);
    } catch (error) {
      throw new Error(getApiError(error, "Could not sign in."));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/admin/auth/logout");
    } catch {
      // A stateless token can be discarded locally even if the API is unavailable.
    } finally {
      authToken.clear();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
