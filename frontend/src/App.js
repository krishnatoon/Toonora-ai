import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/sonner";

import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import Verify from "@/pages/Verify";
import Forgot from "@/pages/Forgot";
import GoogleCallback from "@/pages/GoogleCallback";
import DashboardLayout from "@/layouts/DashboardLayout";
import Dashboard from "@/pages/Dashboard";
import CreateImage from "@/pages/CreateImage";
import AnimateImage from "@/pages/AnimateImage";
import CreateVideo from "@/pages/CreateVideo";
import Storyboard from "@/pages/Storyboard";
import Characters from "@/pages/Characters";
import Projects from "@/pages/Projects";
import Credits from "@/pages/Credits";
import Settings from "@/pages/Settings";
import Admin from "@/pages/Admin";
import AdminSettings from "@/pages/AdminSettings";
import AdminHelp from "@/pages/AdminHelp";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen grid place-items-center text-zinc-400">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user || !user.is_admin) return <Navigate to="/dashboard" replace />;
  return children;
}

function App() {
  return (
    <div className="App grain">
      <AuthProvider>
        <BrowserRouter>
          <Toaster theme="dark" position="top-right" richColors />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/auth/google/callback" element={<GoogleCallback />} />
            <Route element={<Protected><DashboardLayout /></Protected>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/create-image" element={<CreateImage />} />
              <Route path="/animate-image" element={<AnimateImage />} />
              <Route path="/create-video" element={<CreateVideo />} />
              <Route path="/storyboard" element={<Storyboard />} />
              <Route path="/characters" element={<Characters />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/credits" element={<Credits />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
              <Route path="/admin/settings" element={<AdminOnly><AdminSettings /></AdminOnly>} />
              <Route path="/admin/help" element={<AdminOnly><AdminHelp /></AdminOnly>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}

export default App;
