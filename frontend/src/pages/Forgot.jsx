import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import api from "@/lib/api";
import { AuthShell } from "./Login";
import { useNavigate } from "react-router-dom";

export default function Forgot() {
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const requestCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot", { email });
      toast.success(`Reset code sent. (dev: ${data.dev_code})`);
      if (data.dev_code) setCode(data.dev_code);
      setStep(2);
    } catch { toast.error("Failed"); } finally { setLoading(false); }
  };
  const doReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/reset", { email, code, new_password: newPassword });
      toast.success("Password reset · Sign in now");
      nav("/login");
    } catch (err) { toast.error(err?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };
  return (
    <AuthShell title="Reset password" subtitle="We'll email you a reset code.">
      {step === 1 ? (
        <form onSubmit={requestCode} className="space-y-4">
          <Input data-testid="forgot-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com"
            className="bg-[#121214] border-white/10 h-11" />
          <Button data-testid="forgot-submit" disabled={loading} type="submit" className="w-full h-11 bg-[#FA5252] hover:bg-[#E03131] rounded-lg">
            {loading ? "Sending…" : "Send reset code"}
          </Button>
        </form>
      ) : (
        <form onSubmit={doReset} className="space-y-4">
          <Input data-testid="reset-code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code"
            className="bg-[#121214] border-white/10 h-11 font-mono tracking-widest text-center" />
          <Input data-testid="reset-password" required type="password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password"
            className="bg-[#121214] border-white/10 h-11" />
          <Button data-testid="reset-submit" disabled={loading} type="submit" className="w-full h-11 bg-[#FA5252] hover:bg-[#E03131] rounded-lg">
            {loading ? "Resetting…" : "Reset password"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
