import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { jwtDecode } from "jwt-decode";
import { getToken, login as authLogin, logout as authLogout } from "../services/authService";
import type { JwtPayload } from "../types/auth";

type AuthState = {
  isAuthenticated: boolean;
  token: string | null;
  userId: number | null;
  username?: string;
  role?: string;
};

type AuthContextValue = AuthState & {
  login: (u: string, p: string) => Promise<void>;
  logout: () => void;
};

function parseToken(t: string | null) {
  if (!t) return null;
  try {
    const payload = jwtDecode<JwtPayload>(t);
    const isExpired = payload.exp * 1000 < Date.now();
    if (isExpired) return null;
    return {
      token: t,
      userId: payload.sub ? parseInt(payload.sub, 10) : null,
      username: payload.unique_name,
      role: payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] as string | undefined,
    };
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = (() => {
    const parsed = parseToken(getToken());
    if (!parsed) {
      authLogout();
      return { isAuthenticated: false, token: null, userId: null } as AuthState;
    }
    return {
      isAuthenticated: true,
      token: parsed.token,
      userId: parsed.userId,
      username: parsed.username,
      role: parsed.role,
    } as AuthState;
  })();

  const [state, setState] = useState<AuthState>(initial);

  const login = async (usernameOrEmail: string, password: string) => {
    const token = await authLogin({ usernameOrEmail, password }); // snima u localStorage
    const parsed = parseToken(token);
    if (!parsed) throw new Error("Neispravan ili istekao token.");
    setState({
      isAuthenticated: true,
      token: parsed.token,
      userId: parsed.userId,
      username: parsed.username,
      role: parsed.role,
    });
  };

  const logout = () => {
    authLogout();
    setState({ isAuthenticated: false, token: null, userId: null });
  };

  const value: AuthContextValue = useMemo(
    () => ({ ...state, login, logout }),
    [state]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
