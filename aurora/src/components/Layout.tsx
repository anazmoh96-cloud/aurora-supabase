import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { LogOut, User as UserIcon, X, Menu } from "lucide-react";
import { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { LogoIcon } from "./LogoIcon";

export default function Layout() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  
  useEffect(() => {
    const fetchAnnouncement = async () => {
      try {
        const docRef = doc(db, "announcements", "active");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setAnnouncement(data.message);
          
          // Check if this specific announcement (by timestamp or just generally) was dismissed
          const dismissedData = sessionStorage.getItem("dismissedAnnouncement");
          if (dismissedData === data.message) {
            setAnnouncementDismissed(true);
          }
        }
      } catch (err) {
        console.error("Failed to load announcement:", err);
      }
    };
    fetchAnnouncement();
  }, []);

  const handleDismissAnnouncement = () => {
    setAnnouncementDismissed(true);
    if (announcement) {
      sessionStorage.setItem("dismissedAnnouncement", announcement);
    }
  };

  // Example demo mode flag - can be tied to context or environment later
  const isDemoMode = false;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navItems = [
    { name: "Home", path: "/" },
    { name: "Study", path: "/study" },
    { name: "Mock Exam", path: "/mock-exam" },
    { name: "Subscription", path: "/subscription" },
  ];

  if (profile?.role === 'admin' || profile?.isAdmin) {
    navItems.push({ name: "Admin", path: "/admin" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      {/* Demo Mode Banner */}
      {isDemoMode && (
        <div className="w-full bg-plum-800 text-white text-xs font-medium py-1.5 text-center">
          Demo Mode Active — Progress will not be saved.
        </div>
      )}

      {/* Announcement Banner */}
      {announcement && !announcementDismissed && (
        <div className="w-full bg-pink-100 text-plum-900 text-sm font-medium py-2 px-4 flex items-center justify-between shadow-sm relative z-50">
          <div className="flex-1 text-center pr-8">{announcement}</div>
          <button 
            onClick={handleDismissAnnouncement} 
            className="p-1 hover:bg-pink-200 rounded-full transition-colors shrink-0"
            aria-label="Dismiss announcement"
          >
            <X className="w-4 h-4 text-plum-800" />
          </button>
        </div>
      )}

      {/* Top Navbar */}
      <header className="h-16 border-b border-slate-200 px-4 md:px-6 flex items-center justify-between bg-white shrink-0 sticky top-0 z-50">
        <div className="flex items-center space-x-4 md:space-x-12">
          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 -ml-2 text-slate-600 hover:text-plum-800 focus:outline-none"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 md:space-x-3" onClick={() => setMobileMenuOpen(false)}>
            <LogoIcon className="w-7 h-7 md:w-8 md:h-8 shrink-0" />
            <div className="flex flex-col">
              <h1 className="text-lg md:text-xl font-serif italic text-plum-800 tracking-tight leading-none">Aurora OBGYNE</h1>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    isActive 
                      ? "bg-pink-50 text-plum-900" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-plum-800"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center space-x-4">
          <div className="relative">
            <button 
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-10 h-10 rounded-full bg-pink-100 border-2 border-plum-800 flex items-center justify-center transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-plum-800 focus:ring-offset-2"
            >
              <span className="text-plum-800 font-serif font-medium">{profile?.fullName?.[0] || 'U'}</span>
            </button>

            {dropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40"
                  onClick={() => setDropdownOpen(false)}
                ></div>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-50 py-1">
                  <div className="px-4 py-3 border-b border-slate-50">
                    <p className="text-sm font-medium text-slate-900 truncate">{profile?.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">{profile?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="w-full flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 opacity-70" />
                    <span>Profile</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4 opacity-70" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[64px] z-40 bg-white flex flex-col border-t border-slate-100">
          <nav className="flex flex-col py-4 px-6 space-y-2 overflow-y-auto h-full">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                    isActive 
                      ? "bg-pink-50 text-plum-900" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-plum-800"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
