import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import api, { TOKEN_KEY, UNAUTHORIZED_EVENT } from "../services/api";
import { toast } from "react-toastify";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setUser(null);
      setAuthError("");
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await api.get("/auth/me");

      setUser(response.data.user);
      setAuthError("");
    } catch (error) {
      setUser(null);

      // 401: interceptor already removed the token. Anything else
      // (server down, 429, 500) must not log the person out.
      if (error.response?.status !== 401) {
        setAuthError(
          error.response
            ? "The server returned an error. Please try again."
            : "Cannot reach the server. Make sure the backend is running.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);

    return () =>
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    const { token, user: loggedInUser } = response.data;

    localStorage.setItem(TOKEN_KEY, token);
    setAuthError("");
    setUser(loggedInUser);

    toast.success("Welcome back!");

    return loggedInUser;
  };

  const register = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    toast.info("Logged out successfully.");
  };

  const updateUser = useCallback(
    (changes) => setUser((previous) => ({ ...previous, ...changes })),
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        login,
        register,
        logout,
        updateUser,
        retry: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return context;
}
