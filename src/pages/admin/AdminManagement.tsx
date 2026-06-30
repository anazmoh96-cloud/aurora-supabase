import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { Search, Shield, ShieldOff } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminManagement() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<any>(null);

  const loadAdmins = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from("users").select("*").or("is_admin.eq.true,role.eq.admin");
      if (error) throw error;
      setAdmins(data || []);
    } catch (err) { toast.error("Failed to load admins"); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadAdmins(); }, []);

  const handleSearchUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail.trim()) return;
    try {
      setSearchLoading(true);
      setSearchResult(null);
      const { data, error } = await supabase.from("users").select("*").eq("email", searchEmail.trim()).single();
      if (error || !data) { toast.error("No user found with that email"); }
      else { setSearchResult(data); }
    } catch (err) { toast.error("Failed to search user"); }
    finally { setSearchLoading(false); }
  };

  const handleToggleAdmin = async (userId: string, makeAdmin: boolean) => {
    try {
      const { error } = await supabase.from("users").update({
        is_admin: makeAdmin,
        role: makeAdmin ? "admin" : "user",
      }).eq("id", userId);
      if (error) throw error;
      toast.success(makeAdmin ? "Admin granted" : "Admin removed");
      setSearchResult(null);
      setSearchEmail("");
      loadAdmins();
    } catch (err) { toast.error("Failed to update admin status"); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Admin Management</h1>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="font-semibold text-slate-800 mb-4">Add Admin by Email</h2>
        <form onSubmit={handleSearchUser} className="flex gap-3">
          <input
            type="email"
            className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-plum-800"
            placeholder="user@example.com"
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
          />
          <button type="submit" disabled={searchLoading} className="px-4 py-2 bg-plum-800 text-white rounded-xl text-sm disabled:opacity-70">
            {searchLoading ? "Searching..." : "Search"}
          </button>
        </form>

        {searchResult && (
          <div className="mt-4 p-4 bg-slate-50 rounded-xl flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800">{searchResult.full_name}</p>
              <p className="text-sm text-slate-500">{searchResult.email}</p>
            </div>
            <button
              onClick={() => handleToggleAdmin(searchResult.id, !searchResult.is_admin)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-sm font-medium ${searchResult.is_admin ? "bg-red-100 text-red-700 hover:bg-red-200" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"}`}
            >
              {searchResult.is_admin ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
              <span>{searchResult.is_admin ? "Remove Admin" : "Make Admin"}</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="font-semibold text-slate-800 mb-4">Current Admins</h2>
        <div className="space-y-3">
          {admins.map((admin) => (
            <div key={admin.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div>
                <p className="font-medium text-slate-800">{admin.full_name}</p>
                <p className="text-sm text-slate-500">{admin.email}</p>
              </div>
              <button
                onClick={() => handleToggleAdmin(admin.id, false)}
                className="flex items-center space-x-1 px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200"
              >
                <ShieldOff className="w-4 h-4" /><span>Remove</span>
              </button>
            </div>
          ))}
          {admins.length === 0 && <p className="text-sm text-slate-500">No admins found.</p>}
        </div>
      </div>
    </div>
  );
}
