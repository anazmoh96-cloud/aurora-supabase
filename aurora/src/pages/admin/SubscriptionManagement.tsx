import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, writeBatch } from "firebase/firestore";
import { db } from "../../firebase";
import { Search, CheckCircle, XCircle, Clock, Filter, AlertCircle } from "lucide-react";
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
      const snap = await getDocs(collection(db, "users"));
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error(err);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleBulkActivate = async () => {
    if (selectedIds.size === 0 || !bulkDate) return;
    try {
      const batch = writeBatch(db);
      const date = new Date(bulkDate);
      
      selectedIds.forEach(id => {
        const ref = doc(db, "users", id);
        batch.update(ref, {
          subscriptionStatus: "active",
          subscription_expires_at: date
        });
      });

      await batch.commit();
      toast.success(`Updated ${selectedIds.size} subscriptions`);
      setShowBulkModal(false);
      setSelectedIds(new Set());
      setBulkDate("");
      loadUsers();
    } catch (err) {
      console.error(err);
      toast.error("Failed to apply bulk update");
    }
  };

  const handleQuickAction = async (id: string, action: "activate" | "deactivate", days: number = 30) => {
    try {
      const batch = writeBatch(db);
      const ref = doc(db, "users", id);
      
      if (action === "activate") {
        const date = new Date();
        date.setDate(date.getDate() + days);
        batch.update(ref, { subscriptionStatus: "active", subscription_expires_at: date });
      } else {
        batch.update(ref, { subscriptionStatus: "inactive" });
      }
      
      await batch.commit();
      toast.success(action === "activate" ? "Activated" : "Deactivated");
      loadUsers();
    } catch (err) {
      console.error(err);
      toast.error("Action failed");
    }
  };

  const isExpiringSoon = (timestamp: any) => {
    if (!timestamp) return false;
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const in7Days = new Date();
    in7Days.setDate(now.getDate() + 7);
    return date > now && date <= in7Days;
  };

  const filteredUsers = users.filter(user => {
    if (searchTerm && !user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) && !user.email?.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (filterMode === "active") return user.subscriptionStatus === "active";
    if (filterMode === "inactive") return user.subscriptionStatus !== "active";
    if (filterMode === "expiring") return isExpiringSoon(user.subscription_expires_at);
    return true;
  });

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "N/A";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredUsers.map(u => u.id)));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-serif text-plum-900 tracking-tight">Subscription Management</h1>
          <p className="text-slate-500">Manage user access and bulk subscriptions.</p>
        </div>
        
        <div className="flex space-x-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-plum-400 focus:border-transparent outline-none text-sm"
            />
          </div>
          {selectedIds.size > 0 && (
            <button 
              onClick={() => setShowBulkModal(true)}
              className="bg-plum-800 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors whitespace-nowrap"
            >
              Bulk Action ({selectedIds.size})
            </button>
          )}
        </div>
      </div>

      <div className="flex space-x-2 border-b border-slate-200 pb-2">
        {(["all", "active", "inactive", "expiring"] as const).map(mode => (
          <button
            key={mode}
            onClick={() => setFilterMode(mode)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors capitalize ${
              filterMode === mode ? "text-plum-900 border-b-2 border-plum-800" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {mode}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-medium">
                <th className="p-4 w-12 text-center">
                  <input type="checkbox" onChange={toggleSelectAll} checked={selectedIds.size === filteredUsers.length && filteredUsers.length > 0} className="w-4 h-4 text-plum-600 rounded border-slate-300" />
                </th>
                <th className="p-4">User</th>
                <th className="p-4">Status</th>
                <th className="p-4">Expiry Date</th>
                <th className="p-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">Loading...</td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">No users match criteria.</td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const expiring = isExpiringSoon(user.subscription_expires_at);
                  const active = user.subscriptionStatus === "active";
                  return (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 text-center">
                        <input type="checkbox" checked={selectedIds.has(user.id)} onChange={() => toggleSelect(user.id)} className="w-4 h-4 text-plum-600 rounded border-slate-300" />
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900">{user.fullName}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider w-fit ${
                          active ? 'bg-emerald-100 text-emerald-800' : 'bg-pink-100 text-pink-800'
                        }`}>
                          {active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <span className={`text-sm ${expiring ? 'text-amber-600 font-medium' : 'text-slate-600'}`}>
                            {formatDate(user.subscription_expires_at)}
                          </span>
                          {expiring && <AlertCircle className="w-4 h-4 text-amber-500" title="Expiring Soon" />}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        {active ? (
                          <div className="flex items-center justify-end space-x-2">
                            <button onClick={() => handleQuickAction(user.id, "activate", 30)} className="text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors">
                              Extend 30d
                            </button>
                            <button onClick={() => handleQuickAction(user.id, "deactivate")} className="text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors">
                              Deactivate
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => handleQuickAction(user.id, "activate", 30)} className="text-xs font-medium text-plum-800 bg-plum-100 hover:bg-plum-200 px-4 py-1.5 rounded-lg transition-colors">
                            Activate (30d)
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Action Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Bulk Activation</h3>
            <p className="text-sm text-slate-600 mb-4">Set a new expiry date for the {selectedIds.size} selected users.</p>
            <input 
              type="date" 
              value={bulkDate}
              onChange={(e) => setBulkDate(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg mb-6 outline-none focus:border-plum-400"
            />
            <div className="flex justify-end space-x-3">
              <button onClick={() => setShowBulkModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleBulkActivate} className="px-4 py-2 bg-plum-800 text-white rounded-lg hover:bg-plum-900">Apply to All</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
