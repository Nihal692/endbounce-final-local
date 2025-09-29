import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import AppRoutes from "./routes/AppRoutes";
import { useAuth } from "./context/AuthContext"; // 👈 must exist

const App = () => {
  const location = useLocation();
  const { setUser } = useAuth(); // 👈 from your AuthContext
  const { user, bootstrapping } = useAuth();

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

  if (hideLayout) {
    return (
      <div className="min-h-screen w-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <AppRoutes />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      {/* Desktop sidebar (mobile drawer is inside Sidebar.jsx already) */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-y-auto md:ml-64">
        <div className="pt-14">
          <AppRoutes />
        </div>
      </div>
    </div>
  );
};

export default App;
