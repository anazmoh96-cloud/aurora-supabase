import { useState, useEffect } from "react";
import { collection, query, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { UserProfile } from "../types";
import { Users, Database, CheckCircle, XCircle } from "lucide-react";

export default function AdminPanel() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"users" | "mcqs">("users");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const q = query(collection(db, "users"));
      const snapshot = await getDocs(q);
      const fetchedUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
      setUsers(fetchedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleSubscription = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    try {
      await updateDoc(doc(db, "users", userId), {
        subscriptionStatus: newStatus
      });
      setUsers(users.map(u => u.id === userId ? { ...u, subscriptionStatus: newStatus } : u));
    } catch (error) {
      console.error("Error updating subscription:", error);
    }
  };

  return (
    <div className="animate-in fade-in duration-500">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-serif text-plum-800 tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 mt-2">Manage users, subscriptions, and the question bank.</p>
        </div>
      </header>

      <div className="flex space-x-2 border-b border-slate-200 mb-8">
        <button
          onClick={() => setActiveTab("users")}
          className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition-colors ${
            activeTab === "users" ? "border-plum-800 text-plum-900 font-medium" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Users className="w-5 h-5" />
          <span>User Management</span>
        </button>
        <button
          onClick={() => setActiveTab("mcqs")}
          className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition-colors ${
            activeTab === "mcqs" ? "border-plum-800 text-plum-900 font-medium" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Database className="w-5 h-5" />
          <span>MCQ Bank</span>
        </button>
      </div>

      {activeTab === "users" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-[#FAF9F6] text-slate-700 font-medium border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 uppercase tracking-wider text-xs text-slate-500">Name</th>
                  <th className="px-6 py-4 uppercase tracking-wider text-xs text-slate-500">Email</th>
                  <th className="px-6 py-4 uppercase tracking-wider text-xs text-slate-500">Role</th>
                  <th className="px-6 py-4 uppercase tracking-wider text-xs text-slate-500">Status</th>
                  <th className="px-6 py-4 text-right uppercase tracking-wider text-xs text-slate-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center">Loading users...</td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center">No users found.</td></tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900">{user.fullName}</td>
                      <td className="px-6 py-4">{user.email}</td>
                      <td className="px-6 py-4 capitalize">{user.role}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-widest ${
                          user.subscriptionStatus === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {user.subscriptionStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {user.role !== 'admin' && (
                          <button
                            onClick={() => toggleSubscription(user.id, user.subscriptionStatus)}
                            className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg font-medium transition-colors ${
                              user.subscriptionStatus === 'active' 
                                ? 'text-red-600 bg-red-50 hover:bg-red-100' 
                                : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100'
                            }`}
                          >
                            {user.subscriptionStatus === 'active' ? (
                              <><XCircle className="w-4 h-4" /><span>Revoke</span></>
                            ) : (
                              <><CheckCircle className="w-4 h-4" /><span>Activate</span></>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "mcqs" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
          <Database className="w-12 h-12 text-pink-300 mx-auto mb-4" />
          <h2 className="text-xl font-serif text-plum-800 mb-2">MCQ Bank Management</h2>
          <p className="text-slate-500 mb-6">Add, edit, or remove questions from the database.</p>
          <button className="bg-plum-800 text-white px-6 py-3 rounded-xl font-bold uppercase tracking-widest text-sm hover:bg-plum-900 transition-colors">
            Upload New Questions
          </button>
        </div>
      )}
    </div>
  );
}
