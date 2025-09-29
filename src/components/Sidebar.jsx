import React, { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Mail,
  Search,
  Upload,
  Home,
  DollarSign,
  BarChart2,
  Settings,
  Users,
  Plug2,
  LogOut,
  ChevronRight,
  Zap,
  Sparkles,
  Cpu,
  Shield,
  Activity,
  Terminal,
  Cloud,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import anime from "animejs";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
// ⬇️ add these
const MOBILE_BREAKPOINT = 768; // Tailwind's md

function onLinkNavigateCloseDrawer() {
  if (window.innerWidth < MOBILE_BREAKPOINT) {
    window.dispatchEvent(new Event("sidebar:close"));
  }
}

const Sidebar = () => {
  const [hoveredItem, setHoveredItem] = useState(null);
  const [activeGlow, setActiveGlow] = useState(null);
  const [ripple, setRipple] = useState(null);
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const sidebarRef = useRef(null);
  const logoRef = useRef(null);
  // ⬇️ drawer open/close state
  const [isOpen, setIsOpen] = useState(false);

  // listen to global events from Navbar (no extra files/contexts)
  useEffect(() => {
    const open = () => setIsOpen(true);
    const close = () => setIsOpen(false);
    const toggle = () => setIsOpen((v) => !v);

    window.addEventListener("sidebar:open", open);
    window.addEventListener("sidebar:close", close);
    window.addEventListener("sidebar:toggle", toggle);

    return () => {
      window.removeEventListener("sidebar:open", open);
      window.removeEventListener("sidebar:close", close);
      window.removeEventListener("sidebar:toggle", toggle);
    };
  }, []);

  // Initialize animations
  useEffect(() => {
    // Logo animation
    anime({
      targets: logoRef.current,
      translateY: [-20, 0],
      opacity: [0, 1],
      duration: 800,
      easing: "easeOutElastic(1, .8)",
    });

    // Sidebar entry animation
    anime({
      targets: sidebarRef.current,
      translateX: [-300, 0],
      opacity: [0, 1],
      duration: 1000,
      easing: "easeOutElastic(1, .6)",
    });

    // Continuous subtle pulse for active item
    const pulse = anime({
      targets: ".active-item-glow",
      scale: [1, 1.05],
      opacity: [0.8, 1],
      duration: 1500,
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine",
    });

    return () => pulse.pause();
  }, []);

  const handleLogout = () => {
    // Enhanced logout animation
    anime({
      targets: ".logout-btn",
      scale: [1, 0.9, 1.1, 1],
      backgroundColor: ["#fff", "#fee2e2", "#fff"],
      duration: 800,
      easing: "spring(1, 80, 10, 0)",
      complete: () => {
        logout();
        navigate("/login");
      },
    });
  };

  const handleRipple = (e, itemName) => {
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setRipple({ x, y, item: itemName });

    // Ripple animation
    anime({
      targets: `.ripple-effect-${itemName.replace(/\s+/g, "-")}`,
      scale: [0, 10],
      opacity: [0.5, 0],
      duration: 600,
      easing: "easeOutQuad",
    });
  };

  let navItems = [];
  const adminItems = [];

  if (user?.role === "superadmin") {
    navItems = [
      {
        name: "Dashboard",
        icon: <Home size={20} />,
        path: "/superadmin",
        color: "purple",
      },
      {
        name: "Cleaner Requests",
        icon: <Upload size={20} />,
        path: "/superadmin/cleaner",
        color: "indigo",
      },
      {
        name: "Verifier Files",
        icon: <Cloud size={20} />,
        path: "/superadmin/verifier-files",
        color: "red",
      },
      {
        name: "Infrastructure",
        icon: <Cpu size={20} />,
        path: "/superadmin/infrastructure",
        color: "blue",
      },
      {
        name: "Users",
        icon: <Users size={20} />,
        path: "/superadmin/users",
        color: "pink",
      },
      {
        name: "Activity Logs",
        icon: <Activity size={20} />,
        path: "/superadmin/activity-logs",
        color: "green",
      },
      {
        name: "Tickets",
        icon: <Terminal size={20} />,
        path: "/superadmin/tickets",
        color: "yellow",
      },
    ];
  } else {
    navItems = [
      {
        name: "Dashboard",
        icon: <Home size={20} />,
        path: "/dashboard",
        color: "purple",
      },
      {
        name: "Email Verifier",
        icon: <Mail size={20} />,
        path: "/verifier",
        color: "blue",
      },
      {
        name: "Email Finder",
        icon: <Search size={20} />,
        path: "/finder",
        color: "teal",
      },
      {
        name: "Email Cleaner",
        icon: <Upload size={20} />,
        path: "/cleaner",
        color: "green",
      },
      {
        name: "Pricing",
        icon: <DollarSign size={20} />,
        path: "/pricing",
        color: "yellow",
      },
      {
        name: "Integrations",
        icon: <Plug2 size={20} />,
        path: "/integrations",
        color: "indigo",
      },
    ];

    if (user?.role === "admin") {
      adminItems.push(
        {
          name: "Manage Users",
          icon: <Users size={20} />,
          path: "/users",
          color: "pink",
        },
        {
          name: "Credit Logs",
          icon: <BarChart2 size={20} />,
          path: "/admin/credit-logs",
          color: "red",
        }
      );
    }
  }

  const settingsItem = {
    name: "Settings",
    icon: <Settings size={20} />,
    path: "/settings",
    color: "gray",
  };

  return (
    <>
      {/* ===== Desktop static sidebar (md and up) ===== */}
      <motion.aside
        ref={sidebarRef}
        className="hidden md:flex fixed top-0 left-0 h-screen w-72 bg-gradient-to-b from-white to-gray-50 border-r border-gray-200 shadow-2xl z-40 flex-col overflow-hidden"
        style={{ opacity: 0 }} // Initial state for animejs
      >
        {/* Futuristic background elements */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Animated grid lines */}
          <div className="absolute inset-0 opacity-5">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern
                  id="grid"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>

          {/* Active item glow */}
          <AnimatePresence>
            {activeGlow && (
              <motion.div
                className="absolute top-0 left-0 w-full h-full pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              >
                {[...navItems, ...adminItems, settingsItem].map(
                  (item) =>
                    item.name === activeGlow && (
                      <motion.div
                        key={`glow-desktop-${item.name}`}
                        className={`absolute w-64 h-64 rounded-full blur-xl bg-${item.color}-400 opacity-20`}
                        style={{
                          left: "50%",
                          top: "50%",
                          x: "-50%",
                          y: "-50%",
                        }}
                        animate={{
                          scale: [1, 1.3, 1],
                          opacity: [0.1, 0.2, 0.1],
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                      />
                    )
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Logo section with advanced animation */}
        <motion.div
          className="p-4 flex justify-center items-center h-24"
          whileHover={{ scale: 1.05 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <motion.img
            src="/logo4.png"
            alt="Logo"
            className="h-15 object-contain drop-shadow-lg"
            onClick={() =>
              navigate(
                user?.role === "superadmin" ? "/superadmin" : "/dashboard"
              )
            }
            initial={{ opacity: 0, scale: 0.9, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ scale: 1.1, rotate: 3 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </motion.div>

        {/* Navigation items (DESKTOP) */}
        <div className="px-4 py-2 flex-1 overflow-y-auto">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <motion.div
                key={`d-${item.name}`}
                onHoverStart={() => {
                  setHoveredItem(item.name);
                  setActiveGlow(item.name);
                }}
                onHoverEnd={() => {
                  setHoveredItem(null);
                  setActiveGlow(null);
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `group flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden transition-all duration-300 ${
                      isActive
                        ? `bg-gradient-to-r from-${item.color}-50 to-${item.color}-100 text-${item.color}-600 font-semibold border border-${item.color}-100 shadow-md active-item-glow`
                        : `hover:bg-${item.color}-50/50 text-gray-700`
                    }`
                  }
                  onClick={(e) => handleRipple(e, item.name)}
                >
                  {/* Ripple */}
                  {ripple?.item === item.name && (
                    <div
                      className={`absolute ripple-effect-${item.name.replace(
                        /\s+/g,
                        "-"
                      )}`}
                      style={{
                        left: ripple.x,
                        top: ripple.y,
                        width: "20px",
                        height: "20px",
                        backgroundColor: `rgba(99, 102, 241, 0.3)`,
                        borderRadius: "50%",
                        transform: "scale(0)",
                        pointerEvents: "none",
                      }}
                    />
                  )}

                  {/* Hover background */}
                  <AnimatePresence>
                    {hoveredItem === item.name && (
                      <motion.div
                        className={`absolute inset-0 bg-gradient-to-r from-${item.color}-100/30 to-${item.color}-200/20`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                      />
                    )}
                  </AnimatePresence>

                  {/* Hover underline */}
                  <motion.div
                    className={`absolute bottom-0 left-0 w-full h-0.5 bg-${item.color}-400`}
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{
                      scaleX: hoveredItem === item.name ? 1 : 0,
                      opacity: hoveredItem === item.name ? 1 : 0,
                    }}
                    transition={{ duration: 0.3 }}
                  />

                  <div className="flex items-center gap-3 z-10">
                    <motion.div
                      className={`text-${item.color}-500 transition-all duration-300`}
                      animate={{
                        rotate: hoveredItem === item.name ? 10 : 0,
                        scale: hoveredItem === item.name ? [1, 1.2] : 1,
                        y: hoveredItem === item.name ? -2 : 0,
                      }}
                      transition={{
                        type: "spring",
                        repeat: Infinity,
                        repeatType: "reverse",
                      }}
                    >
                      {item.icon}
                    </motion.div>
                    <motion.span
                      className="transition-all duration-300"
                      animate={{
                        x: hoveredItem === item.name ? [0, 5, 0] : 0,
                        textShadow:
                          hoveredItem === item.name
                            ? `0 0 8px rgba(var(--color-${item.color}-500), 0.5)`
                            : "none",
                      }}
                      transition={{ duration: 0.5 }}
                    >
                      {item.name}
                    </motion.span>
                  </div>
                  <motion.div
                    animate={{
                      x: hoveredItem === item.name ? [0, 5, 0] : 0,
                      opacity: hoveredItem === item.name ? 1 : 0.7,
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    <ChevronRight
                      className={`text-${item.color}-400 transition-colors`}
                      size={16}
                    />
                  </motion.div>
                </NavLink>
              </motion.div>
            ))}

            {/* Admin sections (DESKTOP) */}
            {adminItems.length > 0 && (
              <>
                <div className="px-4 py-2 mt-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-t border-gray-100">
                  Administration
                </div>
                {adminItems.map((item) => (
                  <motion.div
                    key={`d-${item.name}`}
                    onHoverStart={() => {
                      setHoveredItem(item.name);
                      setActiveGlow(item.name);
                    }}
                    onHoverEnd={() => {
                      setHoveredItem(null);
                      setActiveGlow(null);
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <NavLink
                      to={item.path}
                      className={({ isActive }) =>
                        `group flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden transition-all duration-300 ${
                          isActive
                            ? `bg-gradient-to-r from-${item.color}-50 to-${item.color}-100 text-${item.color}-600 font-semibold border border-${item.color}-100 shadow-md active-item-glow`
                            : `hover:bg-${item.color}-50/50 text-gray-700`
                        }`
                      }
                      onClick={(e) => handleRipple(e, item.name)}
                    >
                      {/* Ripple */}
                      {ripple?.item === item.name && (
                        <div
                          className={`absolute ripple-effect-${item.name.replace(
                            /\s+/g,
                            "-"
                          )}`}
                          style={{
                            left: ripple.x,
                            top: ripple.y,
                            width: "20px",
                            height: "20px",
                            backgroundColor: `rgba(99, 102, 241, 0.3)`,
                            borderRadius: "50%",
                            transform: "scale(0)",
                            pointerEvents: "none",
                          }}
                        />
                      )}
                      <AnimatePresence>
                        {hoveredItem === item.name && (
                          <motion.div
                            className={`absolute inset-0 bg-gradient-to-r from-${item.color}-100/30 to-${item.color}-200/20`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.3 }}
                          />
                        )}
                      </AnimatePresence>
                      <div className="flex items-center gap-3 z-10">
                        <motion.div
                          className={`text-${item.color}-500 transition-all duration-300`}
                          animate={{
                            rotate: hoveredItem === item.name ? [0, 10] : 0,
                            scale: hoveredItem === item.name ? 1.2 : 1,
                          }}
                          transition={{ ease: "easeInOut", duration: 1 }}
                        >
                          {item.icon}
                        </motion.div>
                        <motion.span
                          className="transition-all duration-300"
                          animate={{
                            x: hoveredItem === item.name ? [0, 5, 0] : 0,
                          }}
                          transition={{ duration: 0.5 }}
                        >
                          {item.name}
                        </motion.span>
                      </div>
                      <motion.div
                        animate={{
                          x: hoveredItem === item.name ? [0, 5, 0] : 0,
                        }}
                        transition={{ duration: 0.3 }}
                      >
                        <ChevronRight
                          className={`text-${item.color}-400 transition-colors`}
                          size={16}
                        />
                      </motion.div>
                    </NavLink>
                  </motion.div>
                ))}
              </>
            )}

            {/* Settings (DESKTOP) */}
            <div className="px-4 py-2 mt-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-t border-gray-100">
              System
            </div>
            <motion.div
              key="d-settings"
              onHoverStart={() => {
                setHoveredItem(settingsItem.name);
                setActiveGlow(settingsItem.name);
              }}
              onHoverEnd={() => {
                setHoveredItem(null);
                setActiveGlow(null);
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <NavLink
                to={settingsItem.path}
                className={({ isActive }) =>
                  `group flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden transition-all duration-300 ${
                    isActive
                      ? `bg-gradient-to-r from-${settingsItem.color}-50 to-${settingsItem.color}-100 text-${settingsItem.color}-600 font-semibold border border-${settingsItem.color}-100 shadow-md active-item-glow`
                      : `hover:bg-${settingsItem.color}-50/50 text-gray-700`
                  }`
                }
                onClick={(e) => handleRipple(e, settingsItem.name)}
              >
                {/* Ripple */}
                {ripple?.item === settingsItem.name && (
                  <div
                    className={`absolute ripple-effect-${settingsItem.name.replace(
                      /\s+/g,
                      "-"
                    )}`}
                    style={{
                      left: ripple.x,
                      top: ripple.y,
                      width: "20px",
                      height: "20px",
                      backgroundColor: `rgba(99, 102, 241, 0.3)`,
                      borderRadius: "50%",
                      transform: "scale(0)",
                      pointerEvents: "none",
                    }}
                  />
                )}
                <AnimatePresence>
                  {hoveredItem === settingsItem.name && (
                    <motion.div
                      className={`absolute inset-0 bg-gradient-to-r from-${settingsItem.color}-100/30 to-${settingsItem.color}-200/20`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    />
                  )}
                </AnimatePresence>
                <div className="flex items-center gap-3 z-10">
                  <motion.div
                    className={`text-${settingsItem.color}-500 transition-all duration-300`}
                    animate={{
                      rotate:
                        hoveredItem === settingsItem.name ? [0, 10, -10, 0] : 0,
                      scale:
                        hoveredItem === settingsItem.name
                          ? [1, 1.2, 1.2, 1]
                          : 1,
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    {settingsItem.icon}
                  </motion.div>
                  <motion.span
                    className="transition-all duration-300"
                    animate={{
                      x: hoveredItem === settingsItem.name ? [0, 5, 0] : 0,
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    {settingsItem.name}
                  </motion.span>
                </div>
                <motion.div
                  animate={{
                    x: hoveredItem === settingsItem.name ? [0, 5, 0] : 0,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <ChevronRight
                    className={`text-${settingsItem.color}-400 transition-colors`}
                    size={16}
                  />
                </motion.div>
              </NavLink>
            </motion.div>
          </nav>
        </div>

        {/* User profile and logout (DESKTOP) */}
        <div className="p-4 border-t border-gray-200 mt-auto">
          {/* ... keep your existing user + logout JSX exactly the same ... */}
          {/* (copy the block you already have) */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <motion.div
                className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-900 flex items-center justify-center text-white font-semibold shadow-lg relative"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {(
                  user?.firstName?.[0] ||
                  user?.name?.[0] ||
                  user?.email?.[0] ||
                  "U"
                ).toUpperCase()}
                <motion.div
                  className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              </motion.div>
              <div>
                <div className="text-sm font-medium text-gray-900 capitalize">
                  {user?.firstName
                    ? `${user.firstName} ${user.lastName}`
                    : user?.name || "User"}
                </div>
                <div className="text-xs text-gray-500">
                  {user?.email || "user@example.com"}
                </div>
              </div>
            </div>
          </div>

          <motion.div
            className="logout-btn"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden cursor-pointer bg-gradient-to-r from-red-50 to-red-100 text-red-600 font-medium border border-red-200 hover:border-red-300 transition-all duration-300 group"
            >
              <AnimatePresence>
                {hoveredItem === "Logout" && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-red-100/30 to-red-200/20"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  />
                )}
              </AnimatePresence>
              <div className="flex items-center gap-3 z-10">
                <motion.div
                  className="text-red-500"
                  animate={{
                    rotate: hoveredItem === "Logout" ? [0, 10, -10, 0] : 0,
                    scale: hoveredItem === "Logout" ? [1, 1.2, 1.2, 1] : 1,
                  }}
                  transition={{ duration: 0.5 }}
                >
                  <LogOut size={20} />
                </motion.div>
                <motion.span
                  className="transition-all duration-300"
                  animate={{
                    x: hoveredItem === "Logout" ? [0, 5, 0] : 0,
                    textShadow:
                      hoveredItem === "Logout"
                        ? "0 0 8px rgba(239, 68, 68, 0.5)"
                        : "none",
                  }}
                  transition={{ duration: 0.5 }}
                >
                  Sign Out
                </motion.span>
              </div>
              <motion.div
                animate={{ x: hoveredItem === "Logout" ? [0, 5, 0] : 0 }}
                transition={{ duration: 0.3 }}
              >
                <ChevronRight
                  className="text-red-400 group-hover:text-red-500 transition-colors"
                  size={16}
                />
              </motion.div>
            </button>
          </motion.div>
        </div>
      </motion.aside>

      {/* ===== Mobile drawer (under md) ===== */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-40 bg-black/40 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
            />
            {/* Slide-in panel */}
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white dark:bg-gray-900 shadow-xl md:hidden flex flex-col overflow-hidden"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "tween", duration: 0.22 }}
            >
              {/* Logo (smaller height) */}
              <motion.div
                className="p-4 flex justify-center items-center h-16"
                whileHover={{ scale: 1.05 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <motion.img
                  src="/logo4.png"
                  alt="Logo"
                  className="h-12 object-contain drop-shadow-lg"
                  onClick={() =>
                    navigate(
                      user?.role === "superadmin" ? "/superadmin" : "/dashboard"
                    )
                  }
                  initial={{ opacity: 0, scale: 0.9, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  whileHover={{ scale: 1.05, rotate: 2 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </motion.div>

              {/* Navigation items (MOBILE) — identical, but close drawer on click */}
              <div className="px-4 py-2 flex-1 overflow-y-auto">
                <nav className="flex flex-col gap-1">
                  {navItems.map((item) => (
                    <motion.div
                      key={`m-${item.name}`}
                      onHoverStart={() => {
                        setHoveredItem(item.name);
                        setActiveGlow(item.name);
                      }}
                      onHoverEnd={() => {
                        setHoveredItem(null);
                        setActiveGlow(null);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `group flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden transition-all duration-300 ${
                            isActive
                              ? `bg-gradient-to-r from-${item.color}-50 to-${item.color}-100 text-${item.color}-600 font-semibold border border-${item.color}-100 shadow-md active-item-glow`
                              : `hover:bg-${item.color}-50/50 text-gray-700`
                          }`
                        }
                        onClick={(e) => {
                          handleRipple(e, item.name);
                          setIsOpen(false);
                        }}
                      >
                        {/* Ripple */}
                        {ripple?.item === item.name && (
                          <div
                            className={`absolute ripple-effect-${item.name.replace(
                              /\s+/g,
                              "-"
                            )}`}
                            style={{
                              left: ripple.x,
                              top: ripple.y,
                              width: "20px",
                              height: "20px",
                              backgroundColor: `rgba(99, 102, 241, 0.3)`,
                              borderRadius: "50%",
                              transform: "scale(0)",
                              pointerEvents: "none",
                            }}
                          />
                        )}

                        {/* Hover background */}
                        <AnimatePresence>
                          {hoveredItem === item.name && (
                            <motion.div
                              className={`absolute inset-0 bg-gradient-to-r from-${item.color}-100/30 to-${item.color}-200/20`}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.3 }}
                            />
                          )}
                        </AnimatePresence>

                        {/* Hover underline */}
                        <motion.div
                          className={`absolute bottom-0 left-0 w-full h-0.5 bg-${item.color}-400`}
                          initial={{ scaleX: 0, opacity: 0 }}
                          animate={{
                            scaleX: hoveredItem === item.name ? 1 : 0,
                            opacity: hoveredItem === item.name ? 1 : 0,
                          }}
                          transition={{ duration: 0.3 }}
                        />

                        <div className="flex items-center gap-3 z-10">
                          <motion.div
                            className={`text-${item.color}-500 transition-all duration-300`}
                            animate={{
                              rotate: hoveredItem === item.name ? 10 : 0,
                              scale: hoveredItem === item.name ? [1, 1.2] : 1,
                              y: hoveredItem === item.name ? -2 : 0,
                            }}
                            transition={{
                              type: "spring",
                              repeat: Infinity,
                              repeatType: "reverse",
                            }}
                          >
                            {item.icon}
                          </motion.div>
                          <motion.span
                            className="transition-all duration-300"
                            animate={{
                              x: hoveredItem === item.name ? [0, 5, 0] : 0,
                              textShadow:
                                hoveredItem === item.name
                                  ? `0 0 8px rgba(var(--color-${item.color}-500), 0.5)`
                                  : "none",
                            }}
                            transition={{ duration: 0.5 }}
                          >
                            {item.name}
                          </motion.span>
                        </div>
                        <motion.div
                          animate={{
                            x: hoveredItem === item.name ? [0, 5, 0] : 0,
                            opacity: hoveredItem === item.name ? 1 : 0.7,
                          }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChevronRight
                            className={`text-${item.color}-400 transition-colors`}
                            size={16}
                          />
                        </motion.div>
                      </NavLink>
                    </motion.div>
                  ))}

                  {/* Admin sections (MOBILE) */}
                  {adminItems.length > 0 && (
                    <>
                      <div className="px-4 py-2 mt-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-t border-gray-100">
                        Administration
                      </div>
                      {adminItems.map((item) => (
                        <motion.div
                          key={`m-${item.name}`}
                          onHoverStart={() => {
                            setHoveredItem(item.name);
                            setActiveGlow(item.name);
                          }}
                          onHoverEnd={() => {
                            setHoveredItem(null);
                            setActiveGlow(null);
                          }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <NavLink
                            to={item.path}
                            className={({ isActive }) =>
                              `group flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden transition-all duration-300 ${
                                isActive
                                  ? `bg-gradient-to-r from-${item.color}-50 to-${item.color}-100 text-${item.color}-600 font-semibold border border-${item.color}-100 shadow-md active-item-glow`
                                  : `hover:bg-${item.color}-50/50 text-gray-700`
                              }`
                            }
                            onClick={(e) => {
                              handleRipple(e, item.name);
                              setIsOpen(false);
                            }}
                          >
                            {/* Ripple */}
                            {ripple?.item === item.name && (
                              <div
                                className={`absolute ripple-effect-${item.name.replace(
                                  /\s+/g,
                                  "-"
                                )}`}
                                style={{
                                  left: ripple.x,
                                  top: ripple.y,
                                  width: "20px",
                                  height: "20px",
                                  backgroundColor: `rgba(99, 102, 241, 0.3)`,
                                  borderRadius: "50%",
                                  transform: "scale(0)",
                                  pointerEvents: "none",
                                }}
                              />
                            )}
                            <AnimatePresence>
                              {hoveredItem === item.name && (
                                <motion.div
                                  className={`absolute inset-0 bg-gradient-to-r from-${item.color}-100/30 to-${item.color}-200/20`}
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.3 }}
                                />
                              )}
                            </AnimatePresence>
                            <div className="flex items-center gap-3 z-10">
                              <motion.div
                                className={`text-${item.color}-500 transition-all duration-300`}
                                animate={{
                                  rotate:
                                    hoveredItem === item.name ? [0, 10] : 0,
                                  scale: hoveredItem === item.name ? 1.2 : 1,
                                }}
                                transition={{ ease: "easeInOut", duration: 1 }}
                              >
                                {item.icon}
                              </motion.div>
                              <motion.span
                                className="transition-all duration-300"
                                animate={{
                                  x: hoveredItem === item.name ? [0, 5, 0] : 0,
                                }}
                                transition={{ duration: 0.5 }}
                              >
                                {item.name}
                              </motion.span>
                            </div>
                            <motion.div
                              animate={{
                                x: hoveredItem === item.name ? [0, 5, 0] : 0,
                              }}
                              transition={{ duration: 0.3 }}
                            >
                              <ChevronRight
                                className={`text-${item.color}-400 transition-colors`}
                                size={16}
                              />
                            </motion.div>
                          </NavLink>
                        </motion.div>
                      ))}
                    </>
                  )}

                  {/* Settings (MOBILE) */}
                  <div className="px-4 py-2 mt-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-t border-gray-100">
                    System
                  </div>
                  <motion.div
                    key="m-settings"
                    onHoverStart={() => {
                      setHoveredItem(settingsItem.name);
                      setActiveGlow(settingsItem.name);
                    }}
                    onHoverEnd={() => {
                      setHoveredItem(null);
                      setActiveGlow(null);
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <NavLink
                      to={settingsItem.path}
                      className={({ isActive }) =>
                        `group flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden transition-all duration-300 ${
                          isActive
                            ? `bg-gradient-to-r from-${settingsItem.color}-50 to-${settingsItem.color}-100 text-${settingsItem.color}-600 font-semibold border border-${settingsItem.color}-100 shadow-md active-item-glow`
                            : `hover:bg-${settingsItem.color}-50/50 text-gray-700`
                        }`
                      }
                      onClick={(e) => {
                        handleRipple(e, settingsItem.name);
                        setIsOpen(false);
                      }}
                    >
                      {/* Ripple */}
                      {ripple?.item === settingsItem.name && (
                        <div
                          className={`absolute ripple-effect-${settingsItem.name.replace(
                            /\s+/g,
                            "-"
                          )}`}
                          style={{
                            left: ripple.x,
                            top: ripple.y,
                            width: "20px",
                            height: "20px",
                            backgroundColor: `rgba(99, 102, 241, 0.3)`,
                            borderRadius: "50%",
                            transform: "scale(0)",
                            pointerEvents: "none",
                          }}
                        />
                      )}
                      <AnimatePresence>
                        {hoveredItem === settingsItem.name && (
                          <motion.div
                            className={`absolute inset-0 bg-gradient-to-r from-${settingsItem.color}-100/30 to-${settingsItem.color}-200/20`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.3 }}
                          />
                        )}
                      </AnimatePresence>
                      <div className="flex items-center gap-3 z-10">
                        <motion.div
                          className={`text-${settingsItem.color}-500 transition-all duration-300`}
                          animate={{
                            rotate:
                              hoveredItem === settingsItem.name
                                ? [0, 10, -10, 0]
                                : 0,
                            scale:
                              hoveredItem === settingsItem.name
                                ? [1, 1.2, 1.2, 1]
                                : 1,
                          }}
                          transition={{ duration: 0.5 }}
                        >
                          {settingsItem.icon}
                        </motion.div>
                        <motion.span
                          className="transition-all duration-300"
                          animate={{
                            x:
                              hoveredItem === settingsItem.name ? [0, 5, 0] : 0,
                          }}
                          transition={{ duration: 0.5 }}
                        >
                          {settingsItem.name}
                        </motion.span>
                      </div>
                      <motion.div
                        animate={{
                          x: hoveredItem === settingsItem.name ? [0, 5, 0] : 0,
                        }}
                        transition={{ duration: 0.3 }}
                      >
                        <ChevronRight
                          className={`text-${settingsItem.color}-400 transition-colors`}
                          size={16}
                        />
                      </motion.div>
                    </NavLink>
                  </motion.div>
                </nav>
              </div>

              {/* User + logout (MOBILE) */}
              <div className="p-4 border-t border-gray-200 mt-auto">
                {/* copy your existing user card + logout block here too */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <motion.div
                      className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-900 flex items-center justify-center text-white font-semibold shadow-lg relative"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {(
                        user?.firstName?.[0] ||
                        user?.name?.[0] ||
                        user?.email?.[0] ||
                        "U"
                      ).toUpperCase()}
                      <motion.div
                        className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    </motion.div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 capitalize">
                        {user?.firstName
                          ? `${user.firstName} ${user.lastName}`
                          : user?.name || "User"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {user?.email || "user@example.com"}
                      </div>
                    </div>
                  </div>
                </div>

                <motion.div
                  className="logout-btn"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-base relative overflow-hidden cursor-pointer bg-gradient-to-r from-red-50 to-red-100 text-red-600 font-medium border border-red-200 hover:border-red-300 transition-all duration-300 group"
                  >
                    <AnimatePresence>
                      {hoveredItem === "Logout" && (
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-red-100/30 to-red-200/20"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3 }}
                        />
                      )}
                    </AnimatePresence>
                    <div className="flex items-center gap-3 z-10">
                      <motion.div
                        className="text-red-500"
                        animate={{
                          rotate:
                            hoveredItem === "Logout" ? [0, 10, -10, 0] : 0,
                          scale:
                            hoveredItem === "Logout" ? [1, 1.2, 1.2, 1] : 1,
                        }}
                        transition={{ duration: 0.5 }}
                      >
                        <LogOut size={20} />
                      </motion.div>
                      <motion.span
                        className="transition-all duration-300"
                        animate={{
                          x: hoveredItem === "Logout" ? [0, 5, 0] : 0,
                          textShadow:
                            hoveredItem === "Logout"
                              ? "0 0 8px rgba(239, 68, 68, 0.5)"
                              : "none",
                        }}
                        transition={{ duration: 0.5 }}
                      >
                        Sign Out
                      </motion.span>
                    </div>
                    <motion.div
                      animate={{ x: hoveredItem === "Logout" ? [0, 5, 0] : 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <ChevronRight
                        className="text-red-400 group-hover:text-red-500 transition-colors"
                        size={16}
                      />
                    </motion.div>
                  </button>
                </motion.div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
