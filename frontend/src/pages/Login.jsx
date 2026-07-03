import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import api from "@/lib/api";

const EMERGENT_AUTH_URL = "https://auth.emergentagent.com/";

export default function Login() {
  const nav = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(email, password);
      toast.success("Welcome back");
      if (!res.email_verified) nav("/verify", { state: { email } });
      else nav("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally { setLoading(false); }
  };

  const googleLogin = () => {
    const redirectUrl = `${window.location.origin}/auth/google/callback`;
    window.location.href = `${EMERGENT_AUTH_URL}?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const useDemo = async () => {
    setEmail("demo@toonora.ai");
    setPassword("demo1234");
    setLoading(true);
    try {
      await login("demo@toonora.ai", "demo1234");
      toast.success("Logged in as demo");
      nav("/dashboard");
    } catch (err) {
      // try seed
      await api.post("/seed").catch(() => {});
      try {
        await login("demo@toonora.ai", "demo1234");
        nav("/dashboard");
      } catch { toast.error("Demo login failed"); }
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Toonora studio.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Email</Label>
          <Input data-testid="login-email" value={email} onChange={(e) => setEmail(e.target.value)} required type="email"
            className="mt-2 bg-[#121214] border-white/10 h-11 focus-visible:ring-[#FA5252]" />
        </div>
        <div>
          <div className="flex justify-between items-baseline"><Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Password</Label>
            <Link to="/forgot" className="text-xs text-[#FA5252] hover:underline" data-testid="forgot-link">Forgot?</Link></div>
          <Input data-testid="login-password" value={password} onChange={(e) => setPassword(e.target.value)} required type="password"
            className="mt-2 bg-[#121214] border-white/10 h-11 focus-visible:ring-[#FA5252]" />
        </div>
        <Button data-testid="login-submit" type="submit" disabled={loading}
          className="w-full h-11 bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="relative my-6"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
        <div className="relative flex justify-center"><span className="bg-[#0A0A0B] px-3 text-xs uppercase tracking-[0.2em] text-zinc-500">Or</span></div></div>
      <Button data-testid="google-login" onClick={googleLogin} variant="outline"
        className="w-full h-11 bg-transparent border-white/10 hover:bg-white/5 text-white rounded-lg">
        Continue with Google
      </Button>
      <Button data-testid="demo-login" onClick={useDemo} variant="ghost"
        className="w-full mt-2 text-zinc-400 hover:text-white">Try demo account</Button>
      <p className="mt-6 text-sm text-center text-zinc-500">
        No account? <Link to="/signup" className="text-[#FA5252] hover:underline" data-testid="to-signup">Create one</Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-[#0A0A0B]">
      <div className="hidden md:block relative overflow-hidden">
        <img src="https://images.pexels.com/photos/23384400/pexels-photo-23384400.jpeg" className="w-full h-full object-cover opacity-40" alt="" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0B]/60 to-[#FA5252]/10" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#FA5252] to-[#FBBF24] grid place-items-center font-display font-black">T</div>
            <div className="font-display text-xl font-bold">Toonora AI</div>
          </div>
          <div className="font-display text-3xl font-bold max-w-md">Turn ideas into animated worlds.</div>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm">
          <Link to="/" className="text-xs uppercase tracking-[0.2em] text-zinc-500 hover:text-white" data-testid="back-home">← Back home</Link>
          <h1 className="font-display text-3xl md:text-4xl font-bold mt-6 mb-2">{title}</h1>
          <p className="text-zinc-400 mb-8">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
