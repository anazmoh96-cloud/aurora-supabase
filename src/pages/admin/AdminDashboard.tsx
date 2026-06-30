import React, { useEffect, useState } from "react";
import { supabase } from "../../supabase";
import { Users, CheckCircle, Clock, Database, Send, Trash } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSubscriptions: 0,
    expiringSoon: 0,
    totalQuestions: 0,
    questionsByCategory: { obstetrics: 0, gynaecology: 0, basics: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const [currentAnnouncement, setCurrentAnnouncement] = useState<any>(null);

  useEffect(() => { loadDashboardData(); }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const { data: users } = await supabase.from("users").select("*");
      const now = new Date();
      const in7Days = new Date(); in7Days.setDate(now.getDate() + 7);

      const activeUsers = (users || []).filter((u) => u.subscription_status === "active");
      const expiringSoon = activeUsers.filter((u) => {
        if (!u.subscription_expires_at) return false;
        const expiry = new Date(u.subscription_expires_at);
        return expiry > now && expiry <= in7Days;
      });

      const { data: questions } = await supabase.from("questions").select("qbank_category");
      const qByCategory = {
        obstetrics: (questions || []).filter((q) => q.qbank_category === "obstetrics").length,
        gynaecology: (questions || []).filter((q) => q.qbank_category === "gynaecology").length,
        basics: (questions || []).filter((q) => q.qbank_category === "basics").length,
      };

      setStats({
        totalUsers: (users || []).length,
        activeSubscriptions: activeUsers.length,
        expiringSoon: expiringSoon.length,
        totalQuestions: (questions || []).length,
        questionsByCategory: qByCategory,
      });

      const { data: ann } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      if (ann) setCurrentAnnouncement(ann);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendAnnouncement = async () => {
    if (!announcement.trim()) return;
    try {
      await supabase.from("announcements").insert({ message: announcement, created_at: new Date().toISOString() });
      toast.success("Announcement sent");
      setAnnouncement("");
      loadDashboardData();
    } catch (err) { toast.error("Failed to send announcement"); }
  };

  const handleDeleteAnnouncement = async () => {
    if (!currentAnnouncement) return;
    try {
      await supabase.from("announcements").delete().eq("id", currentAnnouncement.id);
      toast.success("Announcement deleted");
      setCurrentAnnouncement(null);
    } catch (err) { toast.error("Failed to delete announcement"); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Users, label: "Total Users", value: stats.totalUsers, color: "text-blue-600 bg-blue-50" },
          { icon: CheckCircle, label: "Active Subs", value: stats.activeSubscriptions, color: "text-emerald-600 bg-emerald-50" },
          { icon: Clock, label: "Expiring Soon", value: stats.expiringSoon, color: "text-amber-600 bg-amber-50" },
          { icon: Database, label: "Questions", value: stats.totalQuestions, color: "text-purple-600 bg-purple-50" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-slate-800">{value}</p>
            <p className="text-xs text-slate-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="font-semibold text-slate-800 mb-4">Questions by Category</h2>
        <div className="space-y-3">
          {Object.entries(stats.questionsByCategory).map(([cat, count]) => (
            <div key={cat} className="flex items-center justify-between">
              <span className="text-sm text-slate-600 capitalize">{cat}</span>
              <span className="text-sm font-medium text-slate-800">{count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="font-semibold text-slate-800 mb-4">Announcements</h2>
        {currentAnnouncement && (
          <div className="mb-4 p-4 bg-amber-50 rounded-xl flex items-start justify-between">
            <p className="text-sm text-amber-800">{currentAnnouncement.message}</p>
            <button onClick={handleDeleteAnnouncement} className="ml-3 text-amber-600 hover:text-red-600">
              <Trash className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="flex space-x-3">
          <input
            type="text"
            className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800 text-sm"
            placeholder="Write an announcement..."
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
          />
          <button
            onClick={handleSendAnnouncement}
            className="px-4 py-2 bg-plum-800 text-white rounded-xl hover:bg-plum-900 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
