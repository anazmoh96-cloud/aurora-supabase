import React from "react";
import { useAuth } from "../contexts/AuthContext";
import { useDashboard } from "../hooks/useDashboard";
import WelcomeBanner from "../components/dashboard/WelcomeBanner";
import SubscriptionCard from "../components/dashboard/SubscriptionCard";
import RecentActivity from "../components/dashboard/RecentActivity";

export default function Home() {
  const { profile } = useAuth();
  const { recentActivity, loading } = useDashboard();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div>
      </div>
    );
  }

  return (
    <div className="w-full pb-12">
      <WelcomeBanner />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <SubscriptionCard />
        <RecentActivity recentActivity={recentActivity} />
      </div>
    </div>
  );
}
