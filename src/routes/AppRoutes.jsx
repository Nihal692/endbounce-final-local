import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import Dashboard from "../pages/Dashboard";
import SuperAdminDashboard from "../pages/SuperAdminDashboard";
import EmailVerifier from "../pages/EmailVerifier";
import EmailFinder from "../pages/EmailFinder";
import EmailCleaner from "../pages/EmailCleaner";
import PricingPlans from "../pages/PricingPlans";
import AdminUsers from "../pages/AdminUsers"; // new page for admin
import Navbar from "../components/Navbar";
import ProtectedRoute from "./ProtectedRoute";
import SuperadminCleanerDashboard from "../pages/SuperadminCleanerDashboard";
import CreditUsageLogs from "../pages/CreditUsageLogs";
// import Settings from '../pages/Settings'; // Adjust the path if different
import Settings from "../pages/Settings/Settings";
import PaymentHistory from "../pages/PaymentHistory";
import HelpDesk from "../pages/HelpDesk";
import Integrations from "../pages/Integrations";
import SuperadminUsers from "../pages/SuperadminUsers";
import SuperadminDashboard from "../pages/SuperAdminDashboard";
import SuperadminActivityLogs from "../pages/SuperadminActivityLogs";
import SuperadminInfrastructure from "../pages/SuperadminInfrastructure";
import VerifyEmail from "../pages/VerifyEmail";
import ForgotPassword from "../pages/ForgotPassword";
import VerifyForgotOtp from "../pages/VerifyForgotOtp";
import ResetPassword from "../pages/ResetPassword";
import Profile from "../pages/Settings/Profile";
import Security from "../pages/Settings/Security";
import Password from "../pages/Settings/Password";
import Team from "../pages/Settings/Team";
import Billing from "../pages/Settings/Billing";
import Invoice from "../pages/Settings/Invoice";
import TwoFactorLogin from "../pages/TwoFactorLogin";
import SuperadminVerifierFiles from "../pages/SuperadminVerifierFiles";
import SuperadminTickets from "../pages/SuperadminTickets";
import { Navigate } from "react-router-dom"; // Already imported
import CompleteProfile from "../pages/CompleteProfile";

const AppRoutes = () => {
  const location = useLocation();
  const hideLayout = [
    "/login",
    "/signup",
    "/verify-email",
    "/forgot-password",
    "/verify-forgot-otp",
    "/reset-password",
    "/2fa-login",
    "/2fa-totp",
    "/complete-profile",
  ].includes(location.pathname);

  return (
    <>
      {!hideLayout && <Navbar />}
      <main className={`flex-1 ${!hideLayout ? "bg-gray-50 p-8" : ""}`}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/superadmin"
            element={
              <ProtectedRoute>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/verifier"
            element={
              <ProtectedRoute>
                <EmailVerifier />
              </ProtectedRoute>
            }
          />
          <Route
            path="/finder"
            element={
              <ProtectedRoute>
                <EmailFinder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cleaner"
            element={
              <ProtectedRoute>
                <EmailCleaner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pricing"
            element={
              <ProtectedRoute>
                <PricingPlans />
              </ProtectedRoute>
            }
          />
          <Route
            path="/superadmin/cleaner"
            element={
              <ProtectedRoute>
                <SuperadminCleanerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/credit-logs"
            element={
              <ProtectedRoute>
                <CreditUsageLogs />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            }
          >
            <Route index element={<Profile />} />{" "}
            {/* Redirects to /settings/profile */}
            <Route path="profile" element={<Profile />} />
            <Route path="security" element={<Security />} />
            <Route path="password" element={<Password />} />
            <Route path="team" element={<Team />} />
            <Route path="billing" element={<Billing />} />
            <Route path="invoice" element={<Invoice />} />
          </Route>

          <Route
            path="/payment-history"
            element={
              <ProtectedRoute>
                <PaymentHistory />
              </ProtectedRoute>
            }
          />

          <Route
            path="/help"
            element={
              <ProtectedRoute>
                <HelpDesk />
              </ProtectedRoute>
            }
          />

          <Route
            path="/integrations"
            element={
              <ProtectedRoute>
                <Integrations />
              </ProtectedRoute>
            }
          />

          <Route
            path="/superadmin/dashboard"
            element={
              <ProtectedRoute>
                <SuperadminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/superadmin/users"
            element={
              <ProtectedRoute>
                <SuperadminUsers />
              </ProtectedRoute>
            }
          />

          <Route
            path="/superadmin/verifier-files"
            element={<SuperadminVerifierFiles />}
          />

          <Route
            path="/superadmin/infrastructure"
            element={<SuperadminInfrastructure />}
          />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-forgot-otp" element={<VerifyForgotOtp />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/complete-profile" element={<CompleteProfile />} />

          <Route path="/2fa-login" element={<TwoFactorLogin />} />
          <Route path="/2fa-totp" element={<TwoFactorLogin />} />

          <Route
            path="/superadmin/activity-logs"
            element={
              <ProtectedRoute>
                <SuperadminActivityLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/superadmin/tickets"
            element={
              <ProtectedRoute>
                <SuperadminTickets />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    </>
  );
};

export default AppRoutes;
