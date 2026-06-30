import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import AuthCard from "../components/AuthCard";

export default function OnboardingPage() {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setError("");
    setLoading(true);

    try {
      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        fullName,
        dob,
        phoneNumber,
        isAdmin: false,
        role: "user", // For backwards compatibility
        subscriptionStatus: "inactive",
        createdAt: new Date().toISOString()
      });
      
      await refreshProfile();
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Failed to complete onboarding");
      setLoading(false);
    }
  };

  return (
    <AuthCard 
      title="Complete Your Profile" 
      subtitle="Just a few more details before you start."
    >
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl text-sm text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800 focus:border-transparent transition-all"
            placeholder="Dr. Amina Osman"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
          <input
            type="date"
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800 focus:border-transparent transition-all text-slate-700"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number (WhatsApp)</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-500 font-medium">
              +249
            </div>
            <input
              type="tel"
              required
              className="w-full pl-14 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800 focus:border-transparent transition-all"
              placeholder="123456789"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>
          <p className="mt-1 text-xs text-slate-400">Exclude the leading zero</p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-plum-800 hover:bg-plum-900 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-70 disabled:cursor-not-allowed mt-4"
        >
          {loading ? "Saving..." : "Complete Setup"}
        </button>
      </form>
    </AuthCard>
  );
}
