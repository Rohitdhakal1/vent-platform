import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { getMeApi, loginApi, logoutApi, signupApi } from "../api/auth";
import { LoginPayload, Organization, SignupPayload } from "../types/auth";

interface AuthContextValue {
  org: Organization | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadCurrentOrg = async () => {
      try {
        const data = await getMeApi();
        if (active) {
          setOrg(data.org);
        }
      } catch {
        if (active) {
          setOrg(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCurrentOrg();

    return () => {
      active = false;
    };
  }, []);

  const signup = async (payload: SignupPayload): Promise<void> => {
    const data = await signupApi(payload);
    setOrg(data.org);
  };

  const login = async (payload: LoginPayload): Promise<void> => {
    const data = await loginApi(payload);
    setOrg(data.org);
  };

  const logout = async (): Promise<void> => {
    await logoutApi();
    setOrg(null);
  };

  return (
    <AuthContext.Provider value={{ org, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
