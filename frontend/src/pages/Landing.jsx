import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Film, Layers, Users, Zap, Check } from "lucide-react";

const HERO_BG = "https://images.pexels.com/photos/23384400/pexels-photo-23384400.jpeg";
const SAMPLE_IMG = "https://images.unsplash.com/photo-1618172193763-c511deb635ca?w=1200";

export default function Landing() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#EDEDED]">
      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50 backdrop-blur-xl bg-[#0A0A0B]/60 border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2" data-testid="landing-brand">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#FA5252] to-[#FBBF24] grid place-items-center font-display font-black text-white">T</div>
            <div>
              <div className="font-display text-lg font-bold leading-none">Toonora</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">AI Studio</div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#showcase" className="hover:text-white transition-colors">Showcase</a>
          </nav>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => nav("/login")} data-testid="nav-login" className="text-zinc-300 hover:text-white">Log in</Button>
            <Button onClick={() => nav("/signup")} data-testid="nav-signup" className="bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg">
              Get Started <ArrowRight size={14} className="ml-1" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 -z-0">
          <img src={HERO_BG} className="w-full h-full object-cover opacity-30" alt="" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0A0A0B]/70 to-[#0A0A0B]" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] mb-8 text-xs uppercase tracking-[0.2em] text-zinc-400 fade-up">
            <Sparkles size={12} className="text-[#FBBF24]" /> Now with cinematic video · 8s & 10s
          </div>
          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-black tracking-tight leading-[0.9] mb-6 fade-up">
            Turn ideas into <span className="italic text-[#FA5252]">animated</span> worlds.
          </h1>
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 fade-up">
            An AI studio for filmmakers, storytellers, and dreamers. Generate images, animate stills into cinematic clips, storyboard whole scenes — all in one workspace.
          </p>
          <div className="flex items-center justify-center gap-3 fade-up">
            <Button onClick={() => nav("/signup")} data-testid="hero-get-started"
              className="bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg px-6 py-6 text-base">
              Start free trial <ArrowRight size={16} className="ml-2" />
            </Button>
            <Button variant="outline" onClick={() => nav("/login")} data-testid="hero-signin"
              className="rounded-lg px-6 py-6 text-base border-white/10 bg-transparent hover:bg-white/5 text-white">
              Sign in
            </Button>
          </div>
          <p className="mt-6 text-xs uppercase tracking-[0.2em] text-zinc-600">3-day free trial · 100 credits · No credit card required</p>
        </div>

        {/* Preview frame */}
        <div className="relative max-w-5xl mx-auto mt-16 px-6">
          <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#1A1A1D] shadow-2xl">
            <img src={SAMPLE_IMG} alt="preview" className="w-full aspect-[16/9] object-cover" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 border-t border-white/[0.05]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-2xl mb-16">
            <div className="text-xs uppercase tracking-[0.2em] text-[#FA5252] mb-3">The studio</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight mb-4">One workspace. Every frame.</h2>
            <p className="text-zinc-400 text-lg">From first spark to finished scene — Toonora AI weaves image, motion, and story into a single, tactile studio.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Sparkles, title: "AI Image Generation", desc: "Text-to-image with cinematic styles, aspect ratios, and quality controls." },
              { icon: Film, title: "Animate Stills", desc: "Turn any still image into an 8-10 second cinematic clip with motion controls." },
              { icon: Video, title: "Text to Video", desc: "Describe a scene, direct the camera, choose the style. We render." },
              { icon: Layers, title: "Storyboard Builder", desc: "AI-generated scene cards. Drag, reorder, and animate each frame." },
              { icon: Users, title: "Character Library", desc: "Save reusable characters and inject them into every prompt." },
              { icon: Zap, title: "Credits, Fair Play", desc: "Transparent per-generation cost. Refunds on failure. Daily fair-use limits." },
            ].map(({ icon: Icon, title, desc }, i) => (
              <div key={i} data-testid={`feature-${i}`} className="p-6 rounded-xl border border-white/[0.08] bg-[#121214] hover:border-white/[0.15] transition-colors">
                <div className="w-10 h-10 rounded-lg bg-[#FA5252]/10 border border-[#FA5252]/20 grid place-items-center mb-4 text-[#FA5252]"><Icon size={18} /></div>
                <div className="font-display text-xl font-semibold mb-2">{title}</div>
                <div className="text-sm text-zinc-500 leading-relaxed">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 border-t border-white/[0.05]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="text-xs uppercase tracking-[0.2em] text-[#FA5252] mb-3">Pricing</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold">Plans that scale with your ambition.</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "Starter", price: 12, credits: 300, features: ["300 credits / month", "All models", "HD exports"], id: "starter" },
              { name: "Creator", price: 29, credits: 1000, features: ["1,000 credits / month", "Priority queue", "Storyboard export", "Character library"], id: "creator", featured: true },
              { name: "Studio", price: 79, credits: 3000, features: ["3,000 credits / month", "Team collaboration", "Priority support", "Commercial license"], id: "studio" },
            ].map((p) => (
              <div key={p.id} data-testid={`plan-${p.id}`}
                className={`p-8 rounded-xl border ${p.featured ? "border-[#FA5252] bg-[#FA5252]/[0.03]" : "border-white/10 bg-[#121214]"}`}>
                {p.featured && <div className="text-xs uppercase tracking-[0.2em] text-[#FA5252] mb-3">Most Popular</div>}
                <div className="font-display text-2xl font-bold">{p.name}</div>
                <div className="mt-4 mb-6"><span className="font-display text-5xl font-black">${p.price}</span><span className="text-zinc-500">/mo</span></div>
                <ul className="space-y-2 mb-8">
                  {p.features.map((f) => <li key={f} className="flex items-center gap-2 text-sm text-zinc-400"><Check size={14} className="text-[#FBBF24]" /> {f}</li>)}
                </ul>
                <Button onClick={() => nav("/signup")} className={`w-full rounded-lg ${p.featured ? "bg-[#FA5252] hover:bg-[#E03131]" : "bg-white/5 hover:bg-white/10 border border-white/10"} text-white`}>Get started</Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.05] py-10 text-center text-sm text-zinc-500">
        <div>© 2026 Toonora AI · Turn ideas into animated worlds.</div>
      </footer>
    </div>
  );
}

function Video({ size = 18 }) { return <Film size={size} />; }
