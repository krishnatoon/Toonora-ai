import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import api from "@/lib/api";
import { AuthShell } from "./Login";
import { useAuth } from "@/context/AuthContext";

export default function Verify() {
  const nav = useNavigate();
  const { state } = useLocation();
  const { setToken } = useAuth();
  const [email, setEmail] = useState(state?.email || "");
  const [code, setCode] = useState(state?.dev_code || "");
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/verify", { email, code });
      await setToken(data.token);
      toast.success("Email verified · Trial started");
      nav("/dashboard");
    } catch (err) { toast.error(err?.response?.data?.detail || "Verification failed"); }
    finally { setLoading(false); }
  };
  return (
    <AuthShell title="Verify your email" subtitle="Enter the 6-digit code we sent you.">
      <form onSubmit={submit} className="space-y-4">
        <Input data-testid="verify-email" required type="email" placeholder="you@studio.com" value={email} onChange={(e) => setEmail(e.target.value)}
          className="bg-[#121214] border-white/10 h-11" />
        <Input data-testid="verify-code" required placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)}
          className="bg-[#121214] border-white/10 h-11 font-mono tracking-widest text-center" />
        <Button data-testid="verify-submit" type="submit" disabled={loading}
          className="w-full h-11 bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg">
          {loading ? "Verifying…" : "Verify & Start Trial"}
        </Button>
      </form>
      {state?.dev_code && <p className="mt-4 text-xs text-zinc-500 text-center">Dev code prefilled: <span className="font-mono text-[#FBBF24]">{state.dev_code}</span></p>}
    </AuthShell>
  );
}
