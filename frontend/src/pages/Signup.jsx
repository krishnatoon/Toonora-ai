import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import api from "@/lib/api";
import { AuthShell } from "./Login";

export default function Signup() {
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", display_name: "" });
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/signup", form);
      toast.success(`Verification code sent. (dev: ${data.dev_code})`);
      nav("/verify", { state: { email: form.email, dev_code: data.dev_code } });
    } catch (err) { toast.error(err?.response?.data?.detail || "Signup failed"); }
    finally { setLoading(false); }
  };
  return (
    <AuthShell title="Create your studio" subtitle="3-day free trial. 100 credits included.">
      <form onSubmit={submit} className="space-y-4">
        <div><Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Name</Label>
          <Input data-testid="signup-name" required value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            className="mt-2 bg-[#121214] border-white/10 h-11 focus-visible:ring-[#FA5252]" /></div>
        <div><Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Email</Label>
          <Input data-testid="signup-email" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-2 bg-[#121214] border-white/10 h-11 focus-visible:ring-[#FA5252]" /></div>
        <div><Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Password</Label>
          <Input data-testid="signup-password" required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="mt-2 bg-[#121214] border-white/10 h-11 focus-visible:ring-[#FA5252]" /></div>
        <Button data-testid="signup-submit" type="submit" disabled={loading}
          className="w-full h-11 bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg">
          {loading ? "Creating…" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-center text-zinc-500">
        Have an account? <Link to="/login" className="text-[#FA5252] hover:underline" data-testid="to-login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
