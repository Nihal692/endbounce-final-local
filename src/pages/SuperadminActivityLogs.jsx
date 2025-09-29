import React, { useEffect, useState } from "react";
import API from "@/utils/api";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiActivity,
  FiUser,
  FiSearch,
  FiRefreshCw,
  FiClock,
  FiAlertCircle,
  FiCheckCircle,
  FiInfo,
  FiUpload,
} from "react-icons/fi";
import { Tooltip } from "react-tooltip";
import anime from "animejs";
import { isToday, isThisWeek } from "date-fns";

const SuperadminActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeRange, setTimeRange] = useState("all");
  const [activityType, setActivityType] = useState("all");
  const [selectedLog, setSelectedLog] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 100;

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await API.get("/superadmin/activity-logs");
      setLogs(res.data);
      animateLogs();
    } catch (err) {
      console.error("Error fetching activity logs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const animateLogs = () => {
    anime({
      targets: ".log-row",
      translateY: [20, 0],
      opacity: [0, 1],
      delay: anime.stagger(50),
      duration: 600,
      easing: "easeOutExpo",
    });
  };

  const getActivityIcon = (type = "") => {
    const lower = type.toLowerCase();

    if (lower.includes("verifier"))
      return <FiCheckCircle className="text-green-500" />;
    if (lower.includes("finder")) return <FiSearch className="text-blue-500" />;
    if (lower.includes("cleaner"))
      return <FiUpload className="text-yellow-500" />;
    if (lower.includes("login")) return <FiUser className="text-gray-500" />;
    if (lower.includes("error") || lower.includes("fail"))
      return <FiAlertCircle className="text-red-500" />;

    return <FiInfo className="text-blue-500" />;
  };

  const filteredLogs = logs.filter((log) => {
    const logDate = new Date(Date.parse(log.timestamp));

    const matchesSearch =
      searchTerm === "" ||
      log.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${log.first_name} ${log.last_name}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      log.detail?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType =
      activityType === "all" ||
      log.detail?.toLowerCase().startsWith(activityType);

    const matchesTime =
      timeRange === "all" ||
      (timeRange === "today" && isToday(logDate)) ||
      (timeRange === "week" && isThisWeek(logDate));

    return matchesSearch && matchesType && matchesTime;
  });

  const indexOfLastLog = currentPage * logsPerPage;
  const indexOfFirstLog = indexOfLastLog - logsPerPage;
  const currentLogs = filteredLogs.slice(indexOfFirstLog, indexOfLastLog);
  const totalPages = Math.ceil(filteredLogs.length / logsPerPage);

  const formatDateTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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
            <h1 className="text-3xl font-bold text-gray-800">Activity Logs</h1>
            <p className="text-gray-500">
              Monitor all user activities across the platform
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by user, email, or activity..."
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <FiSearch className="absolute left-3 top-2.5 text-gray-400" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">
              Time Range:
            </label>
            <select
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <option value="all">All Time</option>
              <option value="week">This Week</option>
              <option value="today">Today</option>
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-500">
            Showing {filteredLogs.length} of {logs.length} activities
          </div>
          <motion.button
            onClick={fetchLogs}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <FiRefreshCw className={`${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </motion.button>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Activity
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
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan="4"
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
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                          <p className="mt-2 text-lg font-medium">
                            No activity logs found
                          </p>
                          <p className="text-sm">Try adjusting your filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    currentLogs.map((log) => (
                      <motion.tr
                        key={log.unique_id}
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
                                {log.role && (
                                  <span className="ml-2 bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded-full text-xs">
                                    {log.role}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {getActivityIcon(log.detail)}
                            <div className="text-sm text-gray-900">
                              {log.detail}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <FiClock className="text-gray-400" />
                            {formatDateTime(log.timestamp)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="text-indigo-600 hover:text-indigo-900"
                            data-tooltip-id="details-tooltip"
                            data-tooltip-content="View details"
                          >
                            View Details
                          </button>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </tbody>
              </table>
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-3 py-4">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Log Details Modal */}
      <AnimatePresence>
        {selectedLog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedLog(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
                <h2 className="text-xl font-semibold">Activity Details</h2>
                <p className="text-blue-100">
                  {formatDateTime(selectedLog.timestamp)}
                </p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-1">
                    User
                  </h3>
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-indigo-600 font-medium">
                        {selectedLog.first_name.charAt(0)}
                        {selectedLog.last_name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {selectedLog.first_name} {selectedLog.last_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {selectedLog.email}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-1">
                    Activity Type
                  </h3>
                  <div className="flex items-center gap-2">
                    {getActivityIcon(selectedLog.detail)}
                    <span className="capitalize">
                      {selectedLog.activity_type}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-1">
                    Details
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="whitespace-pre-wrap">{selectedLog.detail}</p>
                  </div>
                </div>

                {selectedLog.metadata && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-1">
                      Additional Data
                    </h3>
                    <div className="bg-gray-50 p-4 rounded-lg overflow-x-auto">
                      <pre className="text-sm">
                        {JSON.stringify(selectedLog.metadata, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                <div className="pt-4">
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Tooltip id="details-tooltip" place="top" effect="solid" />
    </motion.div>
  );
};

export default SuperadminActivityLogs;
