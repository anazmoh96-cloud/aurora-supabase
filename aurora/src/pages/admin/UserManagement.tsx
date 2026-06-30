import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { Search, MoreVertical, Edit2, Shield, ShieldOff, Ban, Trash2, CheckCircle, XCircle } from "lucide-react";
import toast from "react-hot-toast";

export default function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;

  // Modals state
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [showExtendModal, setShowExtendModal] = useState<string | null>(null);
  const [extendDate, setExtendDate] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "users"));
      const loadedUsers = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(loadedUsers);
    } catch (err) {
      console.error("Error loading users:", err);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleUpdateUser = async (userId: string, data: any) => {
    try {
      await updateDoc(doc(db, "users", userId), data);
      toast.success("User updated successfully");
      loadUsers();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update user");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteDoc(doc(db, "users", userId));
      toast.success("User deleted successfully");
      setShowDeleteModal(null);
      loadUsers();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete user");
    }
  };

  const handleExtendExpiry = async () => {
    if (!showExtendModal || !extendDate) return;
    try {
      const date = new Date(extendDate);
      await updateDoc(doc(db, "users", showExtendModal), {
        subscription_expires_at: date,
        subscriptionStatus: "active"
      });
      toast.success("Subscription extended");
      setShowExtendModal(null);
      setExtendDate("");
      loadUsers();
    } catch (err) {
      console.error(err);
      toast.error("Failed to extend subscription");
    }
  };

  const filteredUsers = users.filter(user => 
    user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.phoneNumber?.includes(searchTerm)
  );

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * usersPerPage, 
    currentPage * usersPerPage
  );
  
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "N/A";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-serif text-plum-900 tracking-tight">User Management</h1>
          <p className="text-slate-500">View and manage all registered users.</p>
        </div>
        
        <div className="relative w-full sm:w-64">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-plum-400 focus:border-transparent outline-none text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-medium">
                <th className="p-4">User</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Subscription</th>
                <th className="p-4">Role</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">Loading users...</td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">No users found.</td>
                </tr>
              ) : (
                paginatedUsers.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{user.fullName}</p>
                      <p className="text-xs text-slate-500">Joined: {formatDate(user.createdAt)}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-slate-700">{user.email}</p>
                      <p className="text-xs text-slate-500">{user.phoneNumber}</p>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col space-y-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider w-fit ${
                          user.subscriptionStatus === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-pink-100 text-pink-800'
                        }`}>
                          {user.subscriptionStatus === 'active' ? 'Active' : 'Inactive'}
                        </span>
                        {user.subscription_expires_at && (
                          <span className="text-xs text-slate-500">
                            Expires: {formatDate(user.subscription_expires_at)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider w-fit ${
                        user.isAdmin || user.role === 'admin' ? 'bg-plum-100 text-plum-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {user.isAdmin || user.role === 'admin' ? 'Admin' : 'Student'}
                      </span>
                      {user.banned && (
                         <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider w-fit bg-red-100 text-red-800">
                           Banned
                         </span>
                      )}
                    </td>
                    <td className="p-4 text-right relative">
                      <div className="flex items-center justify-end space-x-2">
                        {user.subscriptionStatus === 'active' ? (
                          <button 
                            onClick={() => handleUpdateUser(user.id, { subscriptionStatus: 'inactive' })}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded transition-colors" title="Deactivate"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button 
                            onClick={() => setShowExtendModal(user.id)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition-colors" title="Activate"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => setShowExtendModal(user.id)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Extend Expiry"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {user.isAdmin || user.role === 'admin' ? (
                          <button 
                            onClick={() => handleUpdateUser(user.id, { isAdmin: false, role: 'student' })}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded transition-colors" title="Demote Admin"
                          >
                            <ShieldOff className="w-4 h-4" />
                          </button>
                        ) : (
                          <button 
                            onClick={() => handleUpdateUser(user.id, { isAdmin: true, role: 'admin' })}
                            className="p-1.5 text-plum-600 hover:bg-plum-50 rounded transition-colors" title="Promote to Admin"
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => handleUpdateUser(user.id, { banned: !user.banned })}
                          className={`p-1.5 rounded transition-colors ${user.banned ? 'text-emerald-600 hover:bg-emerald-50' : 'text-red-600 hover:bg-red-50'}`} 
                          title={user.banned ? "Unban User" : "Ban User"}
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setShowDeleteModal(user.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors" title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
            <span className="text-sm text-slate-500">
              Showing {(currentPage - 1) * usersPerPage + 1} to {Math.min(currentPage * usersPerPage, filteredUsers.length)} of {filteredUsers.length} users
            </span>
            <div className="flex space-x-1">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 bg-white border border-slate-200 rounded text-sm disabled:opacity-50"
              >
                Prev
              </button>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 bg-white border border-slate-200 rounded text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Extend Modal */}
      {showExtendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Set Subscription Expiry</h3>
            <input 
              type="date" 
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg mb-6 outline-none focus:border-plum-400"
            />
            <div className="flex justify-end space-x-3">
              <button onClick={() => setShowExtendModal(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleExtendExpiry} className="px-4 py-2 bg-plum-800 text-white rounded-lg hover:bg-plum-900">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-lg font-bold text-red-600 mb-2">Delete User?</h3>
            <p className="text-slate-600 mb-6 text-sm">Are you sure you want to delete this user? This action cannot be undone.</p>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setShowDeleteModal(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium">Cancel</button>
              <button onClick={() => handleDeleteUser(showDeleteModal)} className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700">Delete Permanently</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
