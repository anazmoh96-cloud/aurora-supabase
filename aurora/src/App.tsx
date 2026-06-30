/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import LoginPage from "./pages/LoginPage";
import OnboardingPage from "./pages/OnboardingPage";
import StudyMode from "./pages/StudyMode";
import QBankView from "./pages/QBankView";
import MockExamLanding from "./pages/MockExamLanding";
import MockExamSession from "./pages/MockExamSession";
import MockExamResults from "./pages/MockExamResults";
import MockExamHistory from "./pages/MockExamHistory";
import Subscription from "./pages/Subscription";
import ProfilePage from "./pages/ProfilePage";
import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import QBankManagement from "./pages/admin/QBankManagement";
import SubscriptionManagement from "./pages/admin/SubscriptionManagement";
import PricingSettings from "./pages/admin/PricingSettings";
import AdminManagement from "./pages/admin/AdminManagement";

function ProtectedRoute({ children, requireAdmin = false, requireSubscription = false }: { children: React.ReactNode, requireAdmin?: boolean, requireSubscription?: boolean }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-plum-800"></div></div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (!profile) {
    return <Navigate to="/onboarding" />;
  }

  if (requireAdmin && profile.role !== 'admin' && !profile.isAdmin) {
    return <Navigate to="/" />;
  }

  if (requireSubscription && profile.role !== 'admin' && !profile.isAdmin && profile.subscriptionStatus !== 'active') {
    return <Navigate to="/subscription" />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-plum-800"></div></div>;
  }

  if (user) {
    if (profile) {
      return <Navigate to="/" />;
    }
    return <Navigate to="/onboarding" />;
  }

  return <>{children}</>;
}

function OnboardingRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-plum-800"></div></div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (profile) {
    return <Navigate to="/" />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/onboarding" element={<OnboardingRoute><OnboardingPage /></OnboardingRoute>} />
          
          <Route path="/" element={<Layout />}>
            <Route index element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="study" element={<ProtectedRoute requireSubscription><StudyMode /></ProtectedRoute>} />
            <Route path="study/:topicId" element={<ProtectedRoute requireSubscription><QBankView /></ProtectedRoute>} />
            <Route path="mock-exam" element={<ProtectedRoute requireSubscription><MockExamLanding /></ProtectedRoute>} />
            <Route path="mock-exam/session" element={<ProtectedRoute requireSubscription><MockExamSession /></ProtectedRoute>} />
            <Route path="mock-exam/results" element={<ProtectedRoute requireSubscription><MockExamResults /></ProtectedRoute>} />
            <Route path="mock-exam/history" element={<ProtectedRoute requireSubscription><MockExamHistory /></ProtectedRoute>} />
            <Route path="subscription" element={<ProtectedRoute><Subscription /></ProtectedRoute>} />
            <Route path="admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="qbank" element={<QBankManagement />} />
              <Route path="subscriptions" element={<SubscriptionManagement />} />
              <Route path="settings" element={<PricingSettings />} />
              <Route path="admins" element={<AdminManagement />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

