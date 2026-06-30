import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../supabase";
import toast from "react-hot-toast";
import { Lock } from "lucide-react";

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: profile?.full_name || profile?.fullName || "",
    dob: profile?.dob || "",
    phoneNumber: profile?.phone_number || profile?.phoneNumber || "",
  });

  const handleEditToggle = () => {
    if (isEditing) {
      setFormData({
        fullName: profile?.full_name || profile?.fullName || "",
        dob: profile?.dob || "",
        phoneNumber: profile?.phone_number || profile?.phoneNumber || "",
      });
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          full_name: formData.fullName,
          dob: formData.dob,
          phone_number: formData.phoneNumber,
        })
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success("Profile updated");
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setIsResettingPassword(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success(`Password reset email sent to ${user.email}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to send password reset email");
    } finally {
      setIsResettingPassword(false);
    }
  };

  const isPasswordProvider = user?.app_metadata?.provider === "email";

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase();
  };

  const displayName = profile?.full_name || profile?.fullName || "";
  const displayEmail = user?.email || "";
  const subscriptionStatus = profile?.subscription_status || profile?.subscriptionStatus || "inactive";
  const subscriptionExpiry = profile?.subscription_expires_at || profile?.subscriptionExpiry;

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold text-slate-800">My Profile</h1>
          <button
            onClick={handleEditToggle}
            className="text-sm text-plum-800 hover:text-plum-900 font-medium transition-colors"
          >
            {isEditing ? "Cancel" : "Edit"}
          </button>
        </div>

        <div className="flex items-center space-x-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-plum-800 flex items-center justify-center text-white text-xl font-semibold">
            {getInitials(displayName)}
          </div>
          <div>
            <p className="font-medium text-slate-800">{displayName}</p>
            <p className="text-sm text-slate-500">{displayEmail}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            {isEditing ? (
              <input
                type="text"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800"
                value={formData.fullName}
                onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
              />
            ) : (
              <p className="px-4 py-3 bg-slate-50 rounded-xl text-slate-700">{displayName || "—"}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
            {isEditing ? (
              <input
                type="date"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800"
                value={formData.dob}
                onChange={(e) => setFormData((p) => ({ ...p, dob: e.target.value }))}
              />
            ) : (
              <p className="px-4 py-3 bg-slate-50 rounded-xl text-slate-700">{profile?.dob || "—"}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
            {isEditing ? (
              <input
                type="tel"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-plum-800"
                value={formData.phoneNumber}
                onChange={(e) => setFormData((p) => ({ ...p, phoneNumber: e.target.value }))}
              />
            ) : (
              <p className="px-4 py-3 bg-slate-50 rounded-xl text-slate-700">
                {profile?.phone_number || profile?.phoneNumber || "—"}
              </p>
            )}
          </div>

          {isEditing && (
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full bg-plum-800 hover:bg-plum-900 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-70"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Subscription</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">Status</p>
            <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${
              subscriptionStatus === "active" ? "bg-emerald-100 text-emerald-700" :
              subscriptionStatus === "pending" ? "bg-amber-100 text-amber-700" :
              "bg-slate-100 text-slate-600"
            }`}>
              {subscriptionStatus.charAt(0).toUpperCase() + subscriptionStatus.slice(1)}
            </span>
          </div>
          {subscriptionExpiry && (
            <div className="text-right">
              <p className="text-sm text-slate-500">Expires</p>
              <p className="text-sm font-medium text-slate-700">
                {new Date(subscriptionExpiry).toLocaleDateString()}
              </p>
            </div>
          )}
        </div>
      </div>

      {isPasswordProvider && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Security</h2>
          <button
            onClick={handlePasswordReset}
            disabled={isResettingPassword}
            className="flex items-center space-x-2 text-sm text-plum-800 hover:text-plum-900 font-medium transition-colors disabled:opacity-70"
          >
            <Lock className="w-4 h-4" />
            <span>{isResettingPassword ? "Sending..." : "Send Password Reset Email"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
