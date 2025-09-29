import React, { useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Shield,
  Key,
  CreditCard,
  FileText,
  ChevronRight,
  Settings as SettingsIcon,
} from "lucide-react";
import anime from "animejs";

const Settings = () => {
  const location = useLocation();
  const particlesRef = useRef(null);

  // Particle animation for sidebar background
  useEffect(() => {
    if (!particlesRef.current) return;

    const createParticle = () => {
      const particle = document.createElement("div");
      particle.style.position = "absolute";
      particle.style.width = `${Math.random() * 3 + 1}px`;
      particle.style.height = particle.style.width;
      particle.style.background = "rgba(99, 102, 241, 0.15)";
      particle.style.borderRadius = "50%";
      particle.style.top = `${Math.random() * 100}%`;
      particle.style.left = `${Math.random() * 100}%`;
      particlesRef.current.appendChild(particle);

      anime({
        targets: particle,
        translateX: `${(Math.random() - 0.5) * 30}px`,
        translateY: `${(Math.random() - 0.5) * 30}px`,
        opacity: [0, 0.6, 0],
        duration: Math.random() * 3000 + 2000,
        easing: "easeOutQuad",
        complete: () => {
          particle.remove();
          createParticle();
        },
      });
    };

    // Create initial particles
    for (let i = 0; i < 12; i++) {
      createParticle();
    }
  }, []);

  // Redirect /settings to /settings/profile
  if (location.pathname === "/settings") {
    return <Navigate to="/settings/profile" replace />;
  }

  const links = [
    {
      to: "profile",
      label: "Your Profile",
      icon: <User className="w-5 h-5" />,
    },
    {
      to: "security",
      label: "Security Settings",
      icon: <Shield className="w-5 h-5" />,
    },
    {
      to: "password",
      label: "Add Password",
      icon: <Key className="w-5 h-5" />,
    },
    {
      to: "billing",
      label: "Billing Settings",
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      to: "invoice",
      label: "Invoice Settings",
      icon: <FileText className="w-5 h-5" />,
    },
  ];

  return (
    <div className="pt-4 flex bg-gradient-to-br from-gray-50 to-gray-100 min-h-[calc(100vh-80px)] p-4">
      {/* Sidebar */}
      <motion.aside
        className="w-72 border-r border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg relative overflow-hidden mr-6"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        {/* Animated particles background */}
        <div
          ref={particlesRef}
          className="absolute inset-0 overflow-hidden pointer-events-none z-0"
        ></div>

        <div className="relative z-10">
          <div className="p-6 border-b border-gray-100">
            <motion.div
              className="flex items-center gap-3 mb-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg shadow-md">
                <SettingsIcon className="text-white w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
            </motion.div>
            <p className="text-sm text-gray-500">
              Manage your account preferences
            </p>
          </div>

          <nav className="p-4">
            <ul className="space-y-2">
              {links.map((link, index) => (
                <motion.li
                  key={link.to}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + index * 0.05 }}
                >
                  <NavLink
                    to={`/settings/${link.to}`}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-4 py-3 rounded-xl transition-all relative overflow-hidden group ${
                        isActive
                          ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 font-medium shadow-sm"
                          : "text-gray-600 hover:bg-gray-50/80"
                      }`
                    }
                  >
                    {/* Hover effect line */}
                    <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-blue-400 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`${
                          location.pathname.includes(link.to)
                            ? "text-blue-600"
                            : "text-gray-400"
                        } group-hover:text-blue-500 transition-colors`}
                      >
                        {link.icon}
                      </span>
                      <span className="group-hover:text-gray-800 transition-colors">
                        {link.label}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
                  </NavLink>
                </motion.li>
              ))}
            </ul>
          </nav>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="h-full overflow-y-auto"
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200/50 p-6 min-h-[500px]">
              <Outlet />
            </div>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Settings;
