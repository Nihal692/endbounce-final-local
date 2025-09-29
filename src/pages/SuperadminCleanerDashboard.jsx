import React, { useEffect, useState } from "react";
import API from "../utils/api";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiDownload,
  FiUpload,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiSearch,
  FiUser,
  FiFile,
  FiFilter,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import { Tooltip } from "react-tooltip";
import Cookies from "js-cookie";

// Build a base URL that works in dev & prod
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || window.location.origin
).replace(/\/+$/, "");

// Build the final download URL (your files live in uploads/cleaner_files)
const downloadUrl = (name) =>
  `${API_BASE}/uploads/cleaner_files/${encodeURIComponent(name)}`;

const statusColors = {
  pending: {
    bg: "bg-yellow-100",
    text: "text-yellow-800",
    icon: <FiClock className="text-yellow-500" />,
  },
  completed: {
    bg: "bg-green-100",
    text: "text-green-800",
    icon: <FiCheckCircle className="text-green-500" />,
  },
  failed: {
    bg: "bg-red-100",
    text: "text-red-800",
    icon: <FiAlertCircle className="text-red-500" />,
  },
  uploaded: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    icon: <FiUpload className="text-blue-500" />,
  },
};

const SuperadminCleanerDashboard = () => {
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [expandedFilters, setExpandedFilters] = useState(false);
  const [sortConfig, setSortConfig] = useState({
    key: "uploaded_at",
    direction: "desc",
  });
  const [selectedFiles, setSelectedFiles] = useState({});

  const fetchCleanerFiles = async () => {
    setIsLoading(true);
    try {
      const res = await API.get("/cleaner/all");
      setFiles(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch cleaner files:", err);
      showToast("Failed to fetch files", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCleanerFiles();
  }, []);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type }), 3000);
  };

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const sortedFiles = [...files].sort((a, b) => {
    if (a[sortConfig.key] < b[sortConfig.key]) {
      return sortConfig.direction === "asc" ? -1 : 1;
    }
    if (a[sortConfig.key] > b[sortConfig.key]) {
      return sortConfig.direction === "asc" ? 1 : -1;
    }
    return 0;
  });

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes === null || bytes === undefined) return "Unknown Size";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  };

  const handleFileUpload = async (e, fileId) => {
    e.preventDefault();
    const formData = new FormData();
    const fileInput = selectedFiles[fileId];
    if (!fileInput) {
      showToast("Please select a file first", "warning");
      return;
    }
    formData.append("file", fileInput);

    try {
      setIsLoading(true);
      await API.post(`/cleaner/upload-cleaned/${fileId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      showToast("Cleaned file uploaded successfully!", "success");
      setSelectedFiles((prev) => ({ ...prev, [fileId]: null }));
      fetchCleanerFiles();
    } catch (error) {
      console.error("Failed to upload cleaned file:", error);
      showToast("Failed to upload cleaned file", "error");
    } finally {
      setIsLoading(false);
      // Reset file input
      fileInput.value = "";
    }
  };

  const filteredFiles = sortedFiles.filter((file) => {
    const matchesSearch =
      file.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.file_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === "all" || file.file_status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = files.reduce((acc, file) => {
    acc[file.file_status] = (acc[file.file_status] || 0) + 1;
    return acc;
  }, {});

  <AnimatePresence>
    {toast.show && (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${
          toast.type === "error"
            ? "bg-red-600"
            : toast.type === "warning"
            ? "bg-yellow-500"
            : "bg-green-600"
        }`}
      >
        {toast.message}
      </motion.div>
    )}
  </AnimatePresence>;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-4 md:p-6 lg:p-8 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <motion.h1
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              className="text-2xl md:text-3xl font-bold text-gray-800"
            >
              <br></br>
              <br></br>
              Data Cleaning Dashboard
            </motion.h1>
            <p className="text-gray-600 mt-1">
              Manage and track all file cleaning processes
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <motion.button
              onClick={fetchCleanerFiles}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
            >
              <FiRefreshCw className={`${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </motion.button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <motion.div
            whileHover={{ y: -5 }}
            className="bg-white p-4 rounded-xl shadow-sm border border-gray-200"
          >
            <h3 className="text-gray-500 text-sm font-medium">Total Files</h3>
            <p className="text-2xl font-bold text-gray-900">{files.length}</p>
          </motion.div>

          {Object.entries(statusCounts).map(([status, count]) => (
            <motion.div
              key={status}
              whileHover={{ y: -5 }}
              className={`bg-white p-4 rounded-xl shadow-sm border border-gray-200`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-500 text-sm font-medium capitalize">
                    {status}
                  </h3>
                  <p
                    className={`text-2xl font-bold ${
                      statusColors[status]?.text || "text-gray-900"
                    }`}
                  >
                    {count}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-opacity-20">
                  {statusColors[status]?.icon || <FiFile />}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="relative w-full">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiSearch className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search files or emails..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="w-full md:w-auto">
                <button
                  onClick={() => setExpandedFilters(!expandedFilters)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 w-full md:w-auto justify-center"
                >
                  <FiFilter />
                  Filters
                  {expandedFilters ? <FiChevronUp /> : <FiChevronDown />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {expandedFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 pt-4 border-t border-gray-200"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Status
                      </label>
                      <select
                        className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                      >
                        <option value="all">All Statuses</option>
                        <option value="uploaded">
                          Uploaded (Pending Cleaning)
                        </option>
                        <option value="completed">Completed</option>
                        <option value="failed">Failed</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Files Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                    onClick={() => handleSort("email")}
                  >
                    <div className="flex items-center gap-1">
                      <FiUser />
                      User
                      {sortConfig.key === "email" && (
                        <span>
                          {sortConfig.direction === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                    onClick={() => handleSort("file_name")}
                  >
                    <div className="flex items-center gap-1">
                      <FiFile />
                      File
                      {sortConfig.key === "file_name" && (
                        <span>
                          {sortConfig.direction === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                    onClick={() => handleSort("uploaded_at")}
                  >
                    <div className="flex items-center gap-1">
                      Uploaded
                      {sortConfig.key === "uploaded_at" && (
                        <span>
                          {sortConfig.direction === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center">
                      <div className="flex justify-center items-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredFiles.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <svg
                          className="h-12 w-12 text-gray-400 mb-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                          />
                        </svg>
                        <p className="text-gray-500 font-medium">
                          No files match your criteria
                        </p>
                        <p className="text-sm text-gray-400 mt-1">
                          Try adjusting your filters
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredFiles.map((file) => (
                    <motion.tr
                      key={file.id}
                      className="hover:bg-gray-50 transition-colors"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                            <span className="text-indigo-600 font-medium">
                              {file.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {file.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {file.file_name}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {statusColors[file.file_status]?.icon || <FiFile />}
                          <span
                            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize 
                            ${
                              statusColors[file.file_status]?.bg ||
                              "bg-gray-100"
                            } 
                            ${
                              statusColors[file.file_status]?.text ||
                              "text-gray-800"
                            }`}
                          >
                            {file.file_status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(file.uploaded_at)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <a
                            href={downloadUrl(
                              file.stored_file_name || file.file_name
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-900 text-white px-4 py-2 rounded-full text-xs font-medium shadow-md hover:shadow-lg hover:from-blue-400 hover:to-indigo-900 transition-all duration-300"
                            data-tooltip-id="download-tooltip"
                            data-tooltip-content="Download original file"
                          >
                            <FiDownload className="text-sm" /> Download
                          </a>

                          {file.file_status === "uploaded" && (
                            <form
                              onSubmit={(e) => handleFileUpload(e, file.id)}
                              className="flex flex-col gap-2"
                            >
                              <input
                                type="file"
                                name="cleanedFile"
                                accept=".csv,.xlsx"
                                className="hidden"
                                id={`file-upload-${file.id}`}
                                onChange={(e) =>
                                  setSelectedFiles((prev) => ({
                                    ...prev,
                                    [file.id]: e.target.files[0] || null,
                                  }))
                                }
                              />

                              <label
                                htmlFor={`file-upload-${file.id}`}
                                className="cursor-pointer bg-gradient-to-r from-blue-500 to-indigo-900 text-white px-4 py-2 rounded-full text-xs font-medium text-center shadow-md hover:shadow-lg hover:from-blue-300 hover:to-indigo-900 transition-all duration-300"
                              >
                                {selectedFiles[file.id]
                                  ? "Change File"
                                  : "Select File"}
                              </label>

                              {selectedFiles[file.id] && (
                                <div className="text-xs text-gray-600 truncate">
                                  {selectedFiles[file.id].name}
                                </div>
                              )}

                              {selectedFiles[file.id] && (
                                <button
                                  type="submit"
                                  className="inline-flex items-center justify-center gap-2 text-xs bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-2 rounded-full font-medium shadow-md hover:shadow-lg hover:from-emerald-600 hover:to-green-500 transition-all duration-300"
                                >
                                  🚀 Upload Cleaned File
                                </button>
                              )}
                            </form>
                          )}
                          {file.file_status === "completed" && (
                            <span className="text-xs text-green-600">
                              Cleaned
                            </span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Tooltip id="download-tooltip" place="top" effect="solid" />
        <Tooltip id="upload-tooltip" place="top" effect="solid" />
      </div>
    </motion.div>
  );
};

export default SuperadminCleanerDashboard;
