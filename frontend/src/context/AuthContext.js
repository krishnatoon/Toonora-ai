import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem("toonora_token");
    if (!token) { setUser(null); setLoading(false); return; }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      localStorage.removeItem("toonora_token");
      setUser(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("toonora_token", data.token);
    await refresh();
    return data;
  };

  const logout = () => {
    localStorage.removeItem("toonora_token");
    setUser(null);
    window.location.href = "/";
  };

  const setToken = async (token) => {
    localStorage.setItem("toonora_token", token);
    await refresh();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh, setToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
