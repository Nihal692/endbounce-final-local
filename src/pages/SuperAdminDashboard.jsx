import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FiUsers,
  FiCreditCard,
  FiUpload,
  FiCheckCircle,
  FiActivity,
  FiRefreshCw,
} from "react-icons/fi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import API from "@/utils/api";
import anime from "animejs";

const SuperadminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await API.get("/superadmin/overview");
      setStats(res.data);
      animateStats();
    } catch (err) {
      console.error("Error fetching superadmin stats", err);
    } finally {
      setIsLoading(false);
    }
  };

  const animateStats = () => {
    // Animate number counters
    anime({
      targets: ".animated-number",
      innerHTML: (el) => {
        const target = parseInt(el.getAttribute("data-value"));
        return [0, target];
      },
      round: 1,
      duration: 1500,
      easing: "easeOutExpo",
    });

    // Animate chart bars
    anime({
      targets: ".chart-bar",
      scaleY: [0, 1],
      transformOrigin: "bottom",
      delay: anime.stagger(100),
      duration: 800,
      easing: "easeOutElastic",
    });

    // Animate cards
    anime({
      targets: ".stats-card",
      translateY: [20, 0],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 600,
      easing: "easeOutExpo",
    });
  };

  const usageChart = stats?.featureUsageChart || [];
  const colors = ["#6366f1", "#8b5cf6", "#a855f7", "#d946ef", "#ec4899"];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <br></br>
        <br></br>
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          className="flex items-center gap-4"
        >
          <div className="p-3 bg-indigo-100 rounded-lg">
            <FiActivity className="text-indigo-600 text-2xl" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Superadmin Overview
            </h1>
            <p className="text-gray-500">
              System-wide statistics and analytics
            </p>
          </div>
        </motion.div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <motion.div className="stats-card" whileHover={{ y: -5 }}>
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-indigo-100 rounded-full">
                      <FiUsers className="text-indigo-600" />
                    </div>
                    <div className="text-gray-500 text-sm">Total Users</div>
                  </div>
                  <div
                    className="text-3xl font-bold text-gray-900 animated-number"
                    data-value={stats?.totalUsers || 0}
                  >
                    {stats?.totalUsers || 0}
                  </div>
                </div>
              </motion.div>

              <motion.div className="stats-card" whileHover={{ y: -5 }}>
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-purple-100 rounded-full">
                      <FiCreditCard className="text-purple-600" />
                    </div>
                    <div className="text-gray-500 text-sm">Credits Used</div>
                  </div>
                  <div
                    className="text-3xl font-bold text-gray-900 animated-number"
                    data-value={stats?.totalCreditsUsed || 0}
                  >
                    {stats?.totalCreditsUsed || 0}
                  </div>
                </div>
              </motion.div>

              <motion.div className="stats-card" whileHover={{ y: -5 }}>
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-pink-100 rounded-full">
                      <FiUpload className="text-pink-600" />
                    </div>
                    <div className="text-gray-500 text-sm">Files Uploaded</div>
                  </div>
                  <div
                    className="text-3xl font-bold text-gray-900 animated-number"
                    data-value={stats?.totalFiles || 0}
                  >
                    {stats?.totalFiles || 0}
                  </div>
                </div>
              </motion.div>

              <motion.div className="stats-card" whileHover={{ y: -5 }}>
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-green-100 rounded-full">
                      <FiCheckCircle className="text-green-600" />
                    </div>
                    <div className="text-gray-500 text-sm">
                      Verifications Done
                    </div>
                  </div>
                  <div
                    className="text-3xl font-bold text-gray-900 animated-number"
                    data-value={stats?.totalVerifications || 0}
                  >
                    {stats?.totalVerifications || 0}
                  </div>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-xl shadow-md p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  Feature Usage Breakdown
                </h2>
                <button
                  onClick={fetchStats}
                  className="flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-lg hover:bg-gray-200 text-sm"
                >
                  <FiRefreshCw
                    className={`${isLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={usageChart}>
                  <XAxis dataKey="feature" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count">
                    {usageChart.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={colors[index % colors.length]}
                        className="chart-bar"
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl shadow-md p-6"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-6">
                Recent Activity Log
              </h2>
              {stats?.recentLogs?.length > 0 ? (
                <ul className="divide-y divide-gray-200">
                  {stats.recentLogs.map((log, idx) => (
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 * idx }}
                      className="py-3 text-sm text-gray-700 flex items-start gap-3"
                    >
                      <div className="flex-shrink-0 h-2 w-2 mt-2 bg-indigo-500 rounded-full"></div>
                      <div>
                        <p className="font-medium">{log.description}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(log.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <svg
                    className="mx-auto h-12 w-12 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <p className="mt-2">No recent activity logs available</p>
                </div>
              )}
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default SuperadminDashboard;
