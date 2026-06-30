import React from "react";
import { Outlet, NavLink } from "react-router-dom";
import { LayoutDashboard, Users, Database, CreditCard, Settings, ShieldAlert } from "lucide-react";

export default function AdminLayout() {
  const adminLinks = [
    { name: "Dashboard", path: "/admin", icon: <LayoutDashboard className="w-5 h-5 mr-2" />, end: true },
    { name: "Users", path: "/admin/users", icon: <Users className="w-5 h-5 mr-2" />, end: false },
    { name: "QBank", path: "/admin/qbank", icon: <Database className="w-5 h-5 mr-2" />, end: false },
    { name: "Subscriptions", path: "/admin/subscriptions", icon: <CreditCard className="w-5 h-5 mr-2" />, end: false },
    { name: "Settings", path: "/admin/settings", icon: <Settings className="w-5 h-5 mr-2" />, end: false },
    { name: "Admins", path: "/admin/admins", icon: <ShieldAlert className="w-5 h-5 mr-2" />, end: false },
  ];

  return (
    <div className="w-full flex flex-col md:flex-row gap-6 animate-in fade-in pb-24">
      {/* Admin Sidebar Navigation */}
      <aside className="w-full md:w-64 shrink-0">
        <div className="bg-white md:rounded-2xl border-b md:border border-slate-200 shadow-sm md:overflow-hidden sticky top-0 md:top-6 z-30 -mx-4 md:mx-0">
          <div className="hidden md:block p-4 border-b border-slate-100 bg-slate-50">
            <h2 className="text-lg font-serif text-plum-900 font-bold">Admin Panel</h2>
          </div>
          <nav className="flex md:flex-col overflow-x-auto no-scrollbar md:p-3 p-1 space-x-2 md:space-x-0 md:space-y-1">
            {adminLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.end}
                className={({ isActive }) =>
                  `flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-plum-800 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-plum-800"
                  }`
                }
              >
                {link.icon}
                {link.name}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
