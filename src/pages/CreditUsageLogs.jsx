import React, { useEffect, useState } from "react";
import API from "../utils/api";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import {
  FiActivity,
  FiClock,
  FiUser,
  FiCreditCard,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import { Tooltip } from "react-tooltip";
import anime from "animejs";

const CreditUsageLogs = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeRange, setTimeRange] = useState("all");
  const [totalCreditsUsed, setTotalCreditsUsed] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportStart, setExportStart] = useState("");
  const [exportEnd, setExportEnd] = useState("");
  const [totalLogs, setTotalLogs] = useState(0);

  const fetchLogs = async () => {
    if (!user || user.role !== "admin") return;
    setIsLoading(true);
    try {
      const res = await API.get(
        `/credits/logs/${user.id}?range=${timeRange}&page=${page}&limit=100&search=${searchTerm}`
      );

      const {
        logs: logsData = [],
        totalLogs,
        totalCreditsUsed,
        totalPages,
      } = res.data;

      setLogs(logsData);
      setTotalLogs(totalLogs || 0);
      setTotalCreditsUsed(totalCreditsUsed || 0);
      setTotalPages(totalPages || 1);

      animateLogs();
    } catch (err) {
      console.error("Failed to load logs", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [user, timeRange, page, searchTerm]);

  const animateLogs = () => {
    anime({
      targets: ".log-row",
      translateY: [20, 0],
      opacity: [0, 1],
      duration: 600,
      delay: anime.stagger(50),
      easing: "easeOutExpo",
    });
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const res = await API.get(
        `/credits/logs/${user.id}?range=${timeRange}&page=${page}&limit=100`
      );
      const { logs: logsData = [], totalCreditsUsed, totalPages } = res.data;

      setLogs(logsData);
      setTotalCreditsUsed(totalCreditsUsed || 0);
      setTotalPages(totalPages || 1);

      // Animate refresh
      anime({
        targets: ".refresh-icon",
        rotate: 360,
        duration: 1000,
        easing: "linear",
      });
    } catch (err) {
      console.error("Failed to refresh logs", err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Helper functions for time filtering
  const isToday = (date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isThisWeek = (date) => {
    const today = new Date();
    const firstDayOfWeek = new Date(
      today.setDate(today.getDate() - today.getDay())
    );
    const lastDayOfWeek = new Date(firstDayOfWeek);
    lastDayOfWeek.setDate(lastDayOfWeek.getDate() + 6);

    return date >= firstDayOfWeek && date <= lastDayOfWeek;
  };

  if (!user || user.role !== "admin") {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex justify-center items-center h-screen"
      >
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Access Restricted
          </h2>
          <p className="text-gray-600 mb-6">
            Only administrators can view this page.
          </p>
          <div className="w-32 h-32 mx-auto bg-gradient-to-r from-red-100 to-pink-100 rounded-full flex items-center justify-center">
            <FiUser className="text-red-500 text-4xl" />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <motion.div
            initial={{ y: -20 }}
            animate={{ y: 0 }}
            className="flex items-center gap-3"
          >
            <div className="p-3 bg-indigo-100 rounded-lg">
              <FiActivity className="text-indigo-600 text-2xl" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-800">
                Credit Usage Logs
              </h2>
              <p className="text-gray-500">
                Track and analyze credit consumption
              </p>
            </div>
          </motion.div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <motion.button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FiRefreshCw
                className={`refresh-icon ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </motion.button>

            <motion.button
              onClick={() => setShowExportModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📥 Export CSV
            </motion.button>
          </div>
        </div>

        {showExportModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white p-6 rounded-xl shadow-lg w-96 text-gray-700">
              <h3 className="text-lg font-bold mb-4">Export Logs</h3>

              <label className="block mb-2">Start Date</label>
              <input
                type="date"
                value={exportStart}
                onChange={(e) => setExportStart(e.target.value)}
                className="w-full p-2 border rounded mb-4"
              />

              <label className="block mb-2">End Date</label>
              <input
                type="date"
                value={exportEnd}
                onChange={(e) => setExportEnd(e.target.value)}
                className="w-full p-2 border rounded mb-4"
              />

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 bg-gray-300 rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!exportStart || !exportEnd) {
                      alert("Please select both start and end dates");
                      return;
                    }
                    window.open(
                      `/api/credits/logs/${user.id}/export?start_date=${exportStart}&end_date=${exportEnd}`,
                      "_blank"
                    );
                    setShowExportModal(false);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 text-gray-700">
          <motion.div
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-xl shadow-md border-l-4 border-blue-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <FiCreditCard className="text-blue-500 text-xl" />
              <h3 className="text-gray-500 text-sm font-medium">Total Logs</h3>
            </div>
            <p className="text-3xl font-bold text-gray-800">
              {totalPages > 0 ? totalLogs : 0}
            </p>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-xl shadow-md border-l-4 border-indigo-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <FiActivity className="text-indigo-500 text-xl" />
              <h3 className="text-gray-500 text-sm font-medium">
                Total Credits Used
              </h3>
            </div>
            <p className="text-3xl font-bold text-gray-800">
              {totalCreditsUsed}
            </p>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-xl shadow-md border-l-4 border-green-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <FiClock className="text-green-500 text-xl" />
              <h3 className="text-gray-500 text-sm font-medium">
                Avg. Daily Usage
              </h3>
            </div>
            <p className="text-3xl font-bold text-gray-800">
              {logs.length > 0 ? Math.round(totalCreditsUsed / 30) : 0}
            </p>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 mb-6 rounded-xl shadow-md text-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by user or feature..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <FiSearch className="absolute left-3 top-3 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Time Range
              </label>
              <select
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)} // 👈 already works
              >
                <option value="week">This Week</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option> {/* 👈 add */}
              </select>
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Feature
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Credits
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center">
                      <div className="flex justify-center items-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      <div className="flex flex-col items-center justify-center">
                        <svg
                          className="h-16 w-16 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        <p className="mt-2 text-lg font-medium">
                          No logs found
                        </p>
                        <p className="text-sm">Try adjusting your filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <motion.tr
                      key={log.id}
                      className="log-row hover:bg-gray-50 transition-colors"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                            <span className="text-indigo-600 font-medium">
                              {log.first_name.charAt(0)}
                              {log.last_name.charAt(0)}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {log.first_name} {log.last_name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {log.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 capitalize">
                          {log.feature === "verifier"
                            ? `Verifier (${log.file_name || "File"})`
                            : log.feature?.replace(/_/g, " ")}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                          {log.credits_used} credits
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(log.used_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.feature === "verifier"
                          ? `${log.valid || 0} valid, ${
                              log.invalid || 0
                            } invalid, ${log.risky || 0} risky`
                          : log.additional_info || "N/A"}
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* ✅ Pagination goes here */}
          <div className="flex justify-between items-center px-6 py-4 bg-gray-50 border-t">
            <div className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </div>
            <div className="space-x-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1 rounded-md border bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1 rounded-md border bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      <Tooltip id="log-tooltip" place="top" effect="solid" />
    </motion.div>
  );
};

export default CreditUsageLogs;
