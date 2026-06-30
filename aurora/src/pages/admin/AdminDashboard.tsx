import React, { useEffect, useState } from "react";
import { collection, query, getDocs, doc, setDoc, deleteDoc, getDoc, where, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase";
import { Users, CheckCircle, Clock, Database, Send, Trash } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSubscriptions: 0,
    expiringSoon: 0,
    totalQuestions: 0,
    questionsByCategory: {
      obstetrics: 0,
      gynaecology: 0,
      basics: 0,
    }
  });
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const [currentAnnouncement, setCurrentAnnouncement] = useState<any>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch users
      const usersSnap = await getDocs(collection(db, "users"));
      const users = usersSnap.docs.map(d => d.data());
      
      const now = new Date();
      const in7Days = new Date();
      in7Days.setDate(now.getDate() + 7);

      const activeUsers = users.filter(u => u.subscriptionStatus === "active");
      
      const expiringSoon = users.filter(u => {
        if (u.subscriptionStatus !== "active" || !u.subscription_expires_at) return false;
        const expiry = u.subscription_expires_at.toDate ? u.subscription_expires_at.toDate() : new Date(u.subscription_expires_at);
        return expiry > now && expiry <= in7Days;
      });

      // Fetch questions
      const qSnap = await getDocs(collection(db, "questions"));
      const questions = qSnap.docs.map(d => d.data());
      
      const qByCategory = {
        obstetrics: questions.filter(q => q.qbankCategory === "obstetrics").length,
        gynaecology: questions.filter(q => q.qbankCategory === "gynaecology").length,
        basics: questions.filter(q => q.qbankCategory === "basics").length,
      };

      setStats({
        totalUsers: users.length,
        activeSubscriptions: activeUsers.length,
        expiringSoon: expiringSoon.length,
        totalQuestions: questions.length,
        questionsByCategory: qByCategory
      });

      // Fetch announcement
      const annDoc = await getDoc(doc(db, "announcements", "active"));
      if (annDoc.exists()) {
        setCurrentAnnouncement(annDoc.data());
        setAnnouncement(annDoc.data().message || "");
      } else {
        setCurrentAnnouncement(null);
      }
    } catch (err) {
      console.error("Error loading dashboard data:", err);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const publishAnnouncement = async () => {
    if (!announcement.trim()) return;
    try {
      await setDoc(doc(db, "announcements", "active"), {
        message: announcement.trim(),
        publishedAt: serverTimestamp()
      });
      toast.success("Announcement published");
      loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to publish announcement");
    }
  };

  const clearAnnouncement = async () => {
    try {
      await deleteDoc(doc(db, "announcements", "active"));
      setAnnouncement("");
      setCurrentAnnouncement(null);
      toast.success("Announcement cleared");
    } catch (err) {
      console.error(err);
      toast.error("Failed to clear announcement");
    }
  };

  if (loading) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-serif text-plum-900 tracking-tight">Dashboard Overview</h1>
        <p className="text-slate-500">Quick statistics and system controls.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-plum-50 rounded-full flex items-center justify-center text-plum-800 shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Users</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalUsers}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Active Subs</p>
            <p className="text-2xl font-bold text-slate-900">{stats.activeSubscriptions}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Expiring Soon</p>
            <p className="text-2xl font-bold text-slate-900">{stats.expiringSoon}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Questions</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalQuestions}</p>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Questions by Category</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
            <p className="text-2xl font-bold text-plum-900">{stats.questionsByCategory.obstetrics}</p>
            <p className="text-sm text-slate-500">Obstetrics</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
            <p className="text-2xl font-bold text-plum-900">{stats.questionsByCategory.gynaecology}</p>
            <p className="text-sm text-slate-500">Gynaecology</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
            <p className="text-2xl font-bold text-plum-900">{stats.questionsByCategory.basics}</p>
            <p className="text-sm text-slate-500">Basics</p>
          </div>
        </div>
      </div>

      {/* Announcement Tool */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-2">Announcement Banner</h2>
        <p className="text-sm text-slate-500 mb-4">
          This message will appear at the top of all pages for all users until cleared.
        </p>

        {currentAnnouncement && (
          <div className="mb-4 p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider mb-1">Currently Active</p>
                <p className="text-emerald-900">{currentAnnouncement.message}</p>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <textarea
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="Type your announcement here..."
            className="w-full h-24 p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-plum-400 focus:border-transparent outline-none resize-none"
          />
          <div className="flex items-center space-x-3">
            <button
              onClick={publishAnnouncement}
              disabled={!announcement.trim()}
              className="flex items-center space-x-2 bg-plum-800 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Publish</span>
            </button>
            <button
              onClick={clearAnnouncement}
              disabled={!currentAnnouncement}
              className="flex items-center space-x-2 bg-white border border-red-200 text-red-600 px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50 disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-400"
            >
              <Trash className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
