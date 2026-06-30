import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { doc, updateDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import { sendPasswordResetEmail } from "firebase/auth";
import toast from "react-hot-toast";
import { Lock } from "lucide-react";

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || "",
    dob: profile?.dob || "",
    phoneNumber: profile?.phoneNumber || "",
  });

  const handleEditToggle = () => {
    if (isEditing) {
      // Cancel logic
      setFormData({
        fullName: profile?.fullName || "",
        dob: profile?.dob || "",
        phoneNumber: profile?.phoneNumber || "",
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
      await updateDoc(doc(db, "users", user.uid), {
        fullName: formData.fullName,
        dob: formData.dob,
        phoneNumber: formData.phoneNumber,
      });
      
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
      await sendPasswordResetEmail(auth, user.email);
      toast.success(`Password reset email sent to ${user.email}`);
    } catch (error: any) {
      console.error("Error sending password reset email:", error);
      toast.error(error.message || "Failed to send password reset email");
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Check if user has password provider
  const isPasswordProvider = user?.providerData.some(
    (provider) => provider.providerId === "password"
  );

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
  };
  
  const formatDate = (dateString?: string | any) => {
    if (!dateString) return "N/A";
    
    // Check if it's a Firestore Timestamp
    if (dateString && typeof dateString === 'object' && dateString.toDate) {
      return dateString.toDate().toLocaleDateString();
    }
    
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return "N/A";
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        
        {/* Header / Banner area */}
        <div className="h-32 bg-gradient-to-r from-plum-900 to-plum-700 relative"></div>
        
        <div className="px-8 pb-8">
          {/* Avatar & Action Button */}
          <div className="flex justify-between items-end -mt-12 mb-8">
            <div className="w-24 h-24 rounded-full bg-[#883B65] text-white flex items-center justify-center text-3xl font-serif border-4 border-white shadow-sm z-10">
              {getInitials(profile?.fullName || "")}
            </div>
            
            <div className="flex space-x-3">
              {isEditing ? (
                <>
                  <button
                    onClick={handleEditToggle}
                    disabled={isSaving}
                    className="px-5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="px-5 py-2 text-sm font-medium bg-[#883B65] text-white hover:bg-plum-900 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isSaving ? "Saving..." : "Save Changes"}
                  </button>
                </>
              ) : (
                <button
                  onClick={handleEditToggle}
                  className="px-5 py-2 text-sm font-medium border border-[#883B65] text-[#883B65] hover:bg-[#FDE8E9] rounded-lg transition-colors"
                >
                  Edit Profile
                </button>
              )}
            </div>
          </div>
          
          <h2 className="text-2xl font-serif text-slate-900 mb-6">Personal Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400"
                />
              ) : (
                <div className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-800 h-[42px] flex items-center">
                  {profile?.fullName || "N/A"}
                </div>
              )}
            </div>
            
            {/* Email (Read Only always) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <div className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-600 h-[42px] flex items-center justify-between" title="Email cannot be changed">
                <span>{profile?.email}</span>
                <Lock className="w-4 h-4 text-slate-400" />
              </div>
            </div>
            
            {/* Date of Birth */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
              {isEditing ? (
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400"
                />
              ) : (
                <div className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-800 h-[42px] flex items-center">
                  {profile?.dob ? formatDate(profile.dob) : "Not provided"}
                </div>
              )}
            </div>
            
            {/* Phone Number */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              {isEditing ? (
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400"
                />
              ) : (
                <div className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-800 h-[42px] flex items-center">
                  {profile?.phoneNumber || "Not provided"}
                </div>
              )}
            </div>
            
          </div>
          
          <div className="mt-10 border-t border-slate-100 pt-8">
            <h2 className="text-xl font-serif text-slate-900 mb-6">Account Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Member Since</label>
                <div className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-600 h-[42px] flex items-center">
                  {formatDate(profile?.createdAt)}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subscription Status</label>
                <div className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-lg h-[42px] flex items-center justify-between">
                  <div className="flex items-center">
                    <span className={`w-2 h-2 rounded-full mr-2 ${profile?.subscriptionStatus === 'active' ? 'bg-green-500' : 'bg-amber-500'}`}></span>
                    <span className="capitalize font-medium text-slate-800">
                      {profile?.subscriptionStatus || 'Inactive'}
                    </span>
                  </div>
                  {profile?.subscription_expires_at && profile.subscriptionStatus === 'active' && (
                    <span className="text-xs text-slate-500">
                      Expires: {formatDate(profile.subscription_expires_at)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Security section (Change Password) */}
          {isPasswordProvider && (
            <div className="mt-10 border-t border-slate-100 pt-8">
              <h2 className="text-xl font-serif text-slate-900 mb-2">Security</h2>
              <p className="text-sm text-slate-500 mb-6">Manage your account security settings.</p>
              
              <button
                onClick={handlePasswordReset}
                disabled={isResettingPassword}
                className="px-5 py-2.5 text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
              >
                {isResettingPassword ? "Sending..." : "Send Password Reset Email"}
              </button>
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}
