import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import api from "../api/axios";
import background from "../assets/images/background.jpg";

function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;

    const syncUser = (nextUser) => {
      if (!active) return;
      setUser(nextUser);
    };

    const refreshUser = async () => {
      try {
        const response = await api.get("/auth/profile");
        const profile = response.data;
        localStorage.setItem("user", JSON.stringify(profile));
        syncUser(profile);
      } catch {
        // Keep the cached login details visible if the profile request is temporarily unavailable.
      }
    };

    const handleUserUpdated = (event) => syncUser(event.detail);
    window.addEventListener("user-updated", handleUserUpdated);
    refreshUser();

    return () => {
      active = false;
      window.removeEventListener("user-updated", handleUserUpdated);
    };
  }, []);

  return (
    <div
      className="app-shell min-h-screen bg-cover bg-center bg-fixed"
      style={{
        backgroundImage: `url(${background})`,
      }}
    >
      {/* Dark Overlay */}
      <div className="min-h-screen bg-black/40 backdrop-blur-sm flex">

        {/* Sidebar */}
        {mobileMenuOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-[55] bg-slate-950/70 backdrop-blur-sm md:hidden"
          />
        )}
        <Sidebar user={user} mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Topbar */}
          <Topbar user={user} onMenuClick={() => setMobileMenuOpen(true)} />

          {/* Page Content */}
          <main className="app-main flex-1 min-w-0 overflow-x-hidden p-6">
            <Outlet />
          </main>

        </div>

      </div>
    </div>
  );
}

export default AppLayout;
