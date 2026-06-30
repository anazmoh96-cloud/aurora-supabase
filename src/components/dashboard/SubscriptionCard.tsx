import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { ShieldCheck, AlertCircle } from "lucide-react";

export default function SubscriptionCard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  
  const status = profile?.subscriptionStatus || "inactive";
  const isActive = status === "active";
  
  // Format expiry date if exists
  let expiryText = "";
  if (isActive && profile?.subscriptionExpiry) {
    const expiryDate = new Date(profile.subscriptionExpiry);
    expiryText = expiryDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-slate-900">Subscription</h3>
        {isActive ? (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Active Plan</span>
          </span>
        ) : (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Free Tier</span>
          </span>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-center">
        {isActive ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              You have full access to all QBank topics, mock exams, and analytics.
            </p>
            {expiryText && (
              <p className="text-xs text-slate-500 font-medium">
                Renews on: <span className="text-slate-800">{expiryText}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              Upgrade your plan to unlock the complete MRCOG QBank, comprehensive mock exams, and advanced performance tracking.
            </p>
            <button 
              onClick={() => navigate('/subscription')}
              className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-plum-800 hover:bg-plum-900 text-white text-sm font-medium rounded-xl transition-colors"
            >
              Upgrade to Premium
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
