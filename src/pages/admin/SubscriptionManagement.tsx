import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { Search, CheckCircle, XCircle, Clock, Filter } from "lucide-react";
import toast from "react-hot-toast";

export default function SubscriptionManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "active" | "inactive" | "expiring">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkDate, setBulkDate] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from("users").select("*");
      if (error) throw error;
      setUsers(data || []);
    } catch (err) { toast.error("Failed to load users"); } 
    finally { setLoading(false); }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleBulkActivate = async () => {
    if (selectedIds.size === 0 || !bulkDate) return;
    try {
      const { error } = await supabase.from("users").update({
        subscription_status: "active",
        subscription_expires_at: new Date(bulkDate).toISOString(),
      }).in("id", Array.from(selectedIds));
      if (error) throw error;
      toast.success(`Updated ${selectedIds.size} subscriptions`);
      setShowBulkModal(false);
      setSelectedIds(new Set());
      setBulkDate("");
      loadUsers();
    } catch (err) { toast.error("Failed to apply bulk update"); }
  };

  const handleQuickAction = async (id: string, action: "activate" | "deactivate", days: number = 30) => {
    try {
      const expiry = new Date(); expiry.setDate(expiry.getDate() + days);
      const update = action === "activate"
        ? { subscription_status: "active", subscription_expires_at: expiry.toISOString() }
        : { subscription_status: "inactive", subscription_expires_at: null };
      const { error } = await supabase.from("users").update(update).eq("id", id);
      if (error) throw error;
      toast.success(action === "activate" ? `Activated for ${days} days` : "Deactivated");
      loadUsers();
    } catch (err) { toast.error("Failed to update subscription"); }
  };

  const now = new Date();
  const in7Days = new Date(); in7Days.setDate(now.getDate() + 7);

  const filtered = users.filter((u) => {
    const matchSearch = u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || u.email?.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchSearch) return false;
    if (filterMode === "active") return u.subscription_status === "active";
    if (filterMode === "inactive") return u.subscription_status !== "active";
    if (filterMode === "expiring") {
      if (u.subscription_status !== "active" || !u.subscription_expires_at) return false;
      const exp = new Date(u.subscription_expires_at);
      return exp > now && exp <= in7Days;
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-slate-800">Subscription Management</h1>
        {selectedIds.size > 0 && (
          <button onClick={() => setShowBulkModal(true)} className="px-4 py-2 bg-plum-800 text-white rounded-xl text-sm">
            Bulk Activate ({selectedIds.size})
          </button>
        )}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Search..." className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-plum-800" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <select className="px-4 py-2 rounded-xl border border-slate-200 text-sm" value={filterMode} onChange={(e) => setFilterMode(e.target.value as any)}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="expiring">Expiring Soon</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 w-8"><input type="checkbox" onChange={(e) => setSelectedIds(e.target.checked ? new Set(filtered.map((u) => u.id)) : new Set())} /></th>
                {["Name", "Email", "Status", "Expires", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3"><input type="checkbox" checked={selectedIds.has(u.id)} onChange={() => toggleSelect(u.id)} /></td>
                  <td className="px-4 py-3 font-medium text-slate-800">{u.full_name || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.subscription_status === "active" ? "bg-emerald-100 text-emerald-700" : u.subscription_status === "pending" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                      {u.subscription_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.subscription_expires_at ? new Date(u.subscription_expires_at).toLocaleDateString() : "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex space-x-2">
                      {u.subscription_status !== "active" ? (
                        <button onClick={() => handleQuickAction(u.id, "activate", 30)} className="px-2 py-1 text-xs bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200">+30d</button>
                      ) : (
                        <button onClick={() => handleQuickAction(u.id, "deactivate")} className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200">Deactivate</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showBulkModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-semibold text-slate-800 mb-4">Bulk Activate {selectedIds.size} users</h3>
            <input type="date" className="w-full px-4 py-2 rounded-xl border border-slate-200 mb-4" value={bulkDate} onChange={(e) => setBulkDate(e.target.value)} />
            <div className="flex space-x-3">
              <button onClick={() => setShowBulkModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-xl text-sm">Cancel</button>
              <button onClick={handleBulkActivate} className="flex-1 px-4 py-2 bg-plum-800 text-white rounded-xl text-sm">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
