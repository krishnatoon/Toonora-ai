import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Home, ImageIcon, Video, Film, Layout, Users, FolderKanban, CreditCard, Settings as Cog, Sparkles, LogOut, Shield, Bell, Key, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useEffect, useState } from "react";

const NAV = [
  { to: "/dashboard", icon: Home, label: "Home", id: "nav-home" },
  { to: "/create-image", icon: ImageIcon, label: "Create Image", id: "nav-create-image" },
  { to: "/animate-image", icon: Film, label: "Animate Image", id: "nav-animate" },
  { to: "/create-video", icon: Video, label: "Create Video", id: "nav-create-video" },
  { to: "/storyboard", icon: Layout, label: "Storyboard", id: "nav-storyboard" },
  { to: "/characters", icon: Users, label: "Characters", id: "nav-characters" },
  { to: "/projects", icon: FolderKanban, label: "Projects", id: "nav-projects" },
  { to: "/credits", icon: CreditCard, label: "Credits", id: "nav-credits" },
  { to: "/settings", icon: Cog, label: "Settings", id: "nav-settings" },
];

function TrialCountdown({ user }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    if (!user?.trial_end) return;
    const tick = () => {
      const end = new Date(user.trial_end).getTime();
      const diff = end - Date.now();
      if (diff <= 0) { setRemaining("Trial ended"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setRemaining(`${d}d ${h}h ${m}m`);
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [user]);
  if (!user?.trial_active) return null;
  return (
    <div className="hidden md:flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-[#FBBF24]/10 border border-[#FBBF24]/20 text-[#FBBF24]" data-testid="trial-countdown">
      <Sparkles size={12} /> Trial ends in {remaining}
    </div>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen flex bg-[#0A0A0B] text-[#EDEDED]">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/[0.08] bg-[#0A0A0B] p-5">
        <div className="flex items-center gap-2 mb-8" onClick={() => nav("/dashboard")} role="button" data-testid="brand-logo">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#FA5252] to-[#FBBF24] grid place-items-center font-display font-black text-white">T</div>
          <div>
            <div className="font-display text-lg font-bold leading-none">Toonora</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">AI Studio</div>
          </div>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {NAV.map(({ to, icon: Icon, label, id }) => (
            <NavLink key={to} to={to} data-testid={id}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${isActive ? "bg-white/[0.06] text-white border border-white/10" : "text-zinc-400 hover:text-white hover:bg-white/[0.03]"}`}>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
          {user?.is_admin && (
            <>
              <NavLink to="/admin" data-testid="nav-admin" end
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${isActive ? "bg-[#FA5252]/10 text-[#FA5252] border border-[#FA5252]/20" : "text-[#FA5252]/80 hover:bg-[#FA5252]/5"}`}>
                <Shield size={16} /> Admin
              </NavLink>
              <NavLink to="/admin/settings" data-testid="nav-admin-settings"
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${isActive ? "bg-[#FA5252]/10 text-[#FA5252] border border-[#FA5252]/20" : "text-[#FA5252]/80 hover:bg-[#FA5252]/5"}`}>
                <Key size={16} /> Integrations
              </NavLink>
              <NavLink to="/admin/help" data-testid="nav-admin-help"
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${isActive ? "bg-[#FA5252]/10 text-[#FA5252] border border-[#FA5252]/20" : "text-[#FA5252]/80 hover:bg-[#FA5252]/5"}`}>
                <HelpCircle size={16} /> Setup Guide
              </NavLink>
            </>
          )}
        </nav>
        <div className="text-xs text-zinc-600 mt-4 border-t border-white/5 pt-4">
          <div className="uppercase tracking-[0.2em] mb-1">Signed in</div>
          <div className="text-zinc-300 truncate">{user?.email}</div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 border-b border-white/[0.08] flex items-center justify-between px-4 md:px-8 bg-[#0A0A0B]/80 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <TrialCountdown user={user} />
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => nav("/credits")} data-testid="credit-balance"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/20 bg-white/[0.02] text-sm transition-colors">
              <Sparkles size={14} className="text-[#FBBF24]" />
              <span className="font-mono font-bold">{user?.credits ?? 0}</span>
              <span className="text-zinc-500 hidden sm:inline">credits</span>
            </button>
            <Button onClick={() => nav("/credits")} size="sm" data-testid="upgrade-btn"
              className="bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg hidden sm:flex">
              Upgrade
            </Button>
            <button className="p-2 rounded-lg hover:bg-white/5 text-zinc-400" data-testid="notifications-btn">
              <Bell size={16} />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="profile-menu">
                  <Avatar className="w-8 h-8"><AvatarFallback className="bg-[#FA5252]/20 text-[#FA5252] text-xs">{user?.display_name?.[0] || "U"}</AvatarFallback></Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#1A1A1D] border-white/10">
                <DropdownMenuItem onClick={() => nav("/settings")} data-testid="menu-settings"><Cog size={14} className="mr-2" /> Settings</DropdownMenuItem>
                <DropdownMenuItem onClick={() => nav("/credits")} data-testid="menu-credits"><CreditCard size={14} className="mr-2" /> Credits</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} data-testid="logout-btn"><LogOut size={14} className="mr-2" /> Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8 overflow-auto"><Outlet /></main>
      </div>
    </div>
  );
}
