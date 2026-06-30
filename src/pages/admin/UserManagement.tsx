import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { Search, Edit2, Shield, ShieldOff, Trash2, CheckCircle, XCircle } from "lucide-react";
import toast from "react-hot-toast";

export default function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;

  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [showExtendModal, setShowExtendModal] = useState<string | null>(null);
  const [extendDate, setExtendDate] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleUpdateUser = async (userId: string, data: any) => {
    try {
      const { error } = await supabase.from("users").update(data).eq("id", userId);
      if (error) throw error;
      toast.success("User updated successfully");
      loadUsers();
    } catch (err) { toast.error("Failed to update user"); }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const { error } = await supabase.from("users").delete().eq("id", userId);
      if (error) throw error;
      toast.success("User deleted successfully");
      setShowDeleteModal(null);
      loadUsers();
    } catch (err) { toast.error("Failed to delete user"); }
  };

  const handleExtendExpiry = async () => {
    if (!showExtendModal || !extendDate) return;
    try {
      const { error } = await supabase.from("users").update({
        subscription_expires_at: new Date(extendDate).toISOString(),
        subscription_status: "active",
      }).eq("id", showExtendModal);
      if (error) throw error;
      toast.success("Subscription extended");
      setShowExtendModal(null);
      setExtendDate("");
      loadUsers();
    } catch (err) { toast.error("Failed to extend subscription"); }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * usersPerPage, currentPage * usersPerPage);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">User Management</h1>
        <span className="text-sm text-slate-500">{filteredUsers.length} users</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name or email..."
          className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800 text-sm"
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {["Name", "Email", "Status", "Expires", "Admin", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{u.full_name || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      u.subscription_status === "active" ? "bg-emerald-100 text-emerald-700" :
                      u.subscription_status === "pending" ? "bg-amber-100 text-amber-700" :
                      "bg-slate-100 text-slate-600"
                    }`}>
                      {u.subscription_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {u.subscription_expires_at ? new Date(u.subscription_expires_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {u.is_admin ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-slate-300" />}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <button onClick={() => setShowExtendModal(u.id)} title="Extend subscription" className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleUpdateUser(u.id, { is_admin: !u.is_admin, role: u.is_admin ? "user" : "admin" })}
                        title={u.is_admin ? "Remove admin" : "Make admin"}
                        className="p-1 text-purple-600 hover:bg-purple-50 rounded-lg"
                      >
                        {u.is_admin ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      </button>
                      <button onClick={() => setShowDeleteModal(u.id)} title="Delete user" className="p-1 text-red-600 hover:bg-red-50 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
            <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)} className="text-sm text-plum-800 disabled:opacity-40">Previous</button>
            <span className="text-sm text-slate-500">Page {currentPage} of {totalPages}</span>
            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)} className="text-sm text-plum-800 disabled:opacity-40">Next</button>
          </div>
        )}
      </div>

      {showExtendModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-semibold text-slate-800 mb-4">Extend Subscription</h3>
            <input type="date" className="w-full px-4 py-2 rounded-xl border border-slate-200 mb-4" value={extendDate} onChange={(e) => setExtendDate(e.target.value)} />
            <div className="flex space-x-3">
              <button onClick={() => setShowExtendModal(null)} className="flex-1 px-4 py-2 border border-slate-200 rounded-xl text-sm">Cancel</button>
              <button onClick={handleExtendExpiry} className="flex-1 px-4 py-2 bg-plum-800 text-white rounded-xl text-sm">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-semibold text-slate-800 mb-2">Delete User?</h3>
            <p className="text-sm text-slate-500 mb-4">This action cannot be undone.</p>
            <div className="flex space-x-3">
              <button onClick={() => setShowDeleteModal(null)} className="flex-1 px-4 py-2 border border-slate-200 rounded-xl text-sm">Cancel</button>
              <button onClick={() => handleDeleteUser(showDeleteModal)} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl text-sm">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
