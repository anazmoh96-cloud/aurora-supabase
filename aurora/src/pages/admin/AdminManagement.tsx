import React, { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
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
      const q1 = query(collection(db, "users"), where("isAdmin", "==", true));
      const q2 = query(collection(db, "users"), where("role", "==", "admin"));
      
      const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
      
      const adminMap = new Map();
      snap1.docs.forEach(d => adminMap.set(d.id, { id: d.id, ...d.data() }));
      snap2.docs.forEach(d => adminMap.set(d.id, { id: d.id, ...d.data() }));
      
      setAdmins(Array.from(adminMap.values()));
    } catch (err) {
      console.error(err);
      toast.error("Failed to load admins");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const handleSearchUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail.trim()) return;
    try {
      setSearchLoading(true);
      setSearchResult(null);
      const q = query(collection(db, "users"), where("email", "==", searchEmail.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        toast.error("No user found with that email");
      } else {
        setSearchResult({ id: snap.docs[0].id, ...snap.docs[0].data() });
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to search user");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleToggleAdmin = async (userId: string, makeAdmin: boolean) => {
    if (!makeAdmin && !window.confirm("Are you sure you want to revoke admin rights?")) return;
    
    try {
      await updateDoc(doc(db, "users", userId), {
        isAdmin: makeAdmin,
        role: makeAdmin ? 'admin' : 'student'
      });
      toast.success(makeAdmin ? "User promoted to Admin" : "Admin rights revoked");
      
      if (searchResult && searchResult.id === userId) {
        setSearchResult({ ...searchResult, isAdmin: makeAdmin, role: makeAdmin ? 'admin' : 'student' });
      }
      
      loadAdmins();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update role");
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "N/A";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  };

  return (
    <div className="space-y-10 max-w-5xl">
      <div>
        <h1 className="text-2xl font-serif text-plum-900 tracking-tight">Admin Management</h1>
        <p className="text-slate-500">Manage system administrators and elevated privileges.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Promote User to Admin</h2>
        <form onSubmit={handleSearchUser} className="flex space-x-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="email"
              placeholder="Search user by email address..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-plum-400 focus:border-transparent outline-none text-sm"
              required
            />
          </div>
          <button 
            type="submit"
            disabled={searchLoading}
            className="bg-slate-100 text-slate-700 px-6 py-2.5 rounded-xl font-medium hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            {searchLoading ? 'Searching...' : 'Find User'}
          </button>
        </form>

        {searchResult && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between max-w-2xl">
            <div>
              <p className="font-bold text-slate-900">{searchResult.fullName}</p>
              <p className="text-sm text-slate-500">{searchResult.email}</p>
              <p className="text-xs text-slate-400 mt-1">Joined {formatDate(searchResult.createdAt)}</p>
            </div>
            <div>
              {searchResult.isAdmin || searchResult.role === 'admin' ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-plum-100 text-plum-800 text-sm font-bold">
                  <Shield className="w-4 h-4 mr-1.5" />
                  Already Admin
                </span>
              ) : (
                <button
                  onClick={() => handleToggleAdmin(searchResult.id, true)}
                  className="bg-plum-800 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors"
                >
                  Promote to Admin
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h2 className="text-lg font-bold text-slate-900">Current Administrators</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-medium">
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Joined</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">Loading administrators...</td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">No administrators found.</td>
                </tr>
              ) : (
                admins.map(admin => (
                  <tr key={admin.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{admin.fullName}</p>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{admin.email}</td>
                    <td className="p-4 text-sm text-slate-600">{formatDate(admin.createdAt)}</td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleToggleAdmin(admin.id, false)}
                        className="flex items-center space-x-1.5 justify-end w-full text-red-600 hover:text-red-800 font-medium text-sm transition-colors"
                      >
                        <ShieldOff className="w-4 h-4" />
                        <span>Revoke Admin</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
