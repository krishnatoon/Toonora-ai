import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export default function GoogleCallback() {
  const nav = useNavigate();
  const { setToken } = useAuth();
  useEffect(() => {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const session_id = params.get("session_id");
    if (!session_id) { toast.error("Missing session"); nav("/login"); return; }
    (async () => {
      try {
        const { data } = await api.post("/auth/google/session", { session_id });
        await setToken(data.token);
        toast.success("Signed in with Google");
        nav("/dashboard");
      } catch (err) {
        toast.error(err?.response?.data?.detail || "Google login failed");
        nav("/login");
      }
    })();
  }, [nav, setToken]);
  return <div className="min-h-screen grid place-items-center text-zinc-400">Signing you in…</div>;
}
