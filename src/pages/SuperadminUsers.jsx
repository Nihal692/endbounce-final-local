import React, { useEffect, useState } from "react";
import API from "@/utils/api";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUser,
  FiUsers,
  FiCreditCard,
  FiFileText,
  FiSearch,
  FiMail,
  FiRefreshCw,
  FiChevronDown,
  FiChevronUp,
  FiCheckCircle,
} from "react-icons/fi";
import { Tooltip } from "react-tooltip";
import anime from "animejs";

const SuperadminUsers = () => {
  const [admins, setAdmins] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedSections, setExpandedSections] = useState({
    subUsers: true,
    creditLogs: true,
    cleanerFiles: true,
    finderLogs: true,
    verifierLogs: true,
  });

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    setIsLoading(true);
    try {
      const res = await API.get("/superadmin/users");
      setAdmins(res.data);
      animateCards();
    } catch (err) {
      console.error("Error fetching admins", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserDetails = async (id) => {
    setIsLoading(true);
    try {
      const res = await API.get(`/superadmin/user-details/${id}`);
      setDetails(res.data);
      setSelectedUser(id);
      animateDetails();
    } catch (err) {
      console.error("Error fetching user details", err);
    } finally {
      setIsLoading(false);
    }
  };

  const animateCards = () => {
    anime({
      targets: ".user-card",
      translateY: [20, 0],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 600,
      easing: "easeOutExpo",
    });
  };

  const animateDetails = () => {
    anime({
      targets: ".detail-section",
      translateY: [10, 0],
      opacity: [0, 1],
      delay: anime.stagger(50),
      duration: 400,
      easing: "easeOutExpo",
    });
  };

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const filteredAdmins = admins.filter(
    (admin) =>
      `${admin.first_name} ${admin.last_name}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      admin.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      admin.company?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
            <FiUsers className="text-indigo-600 text-2xl" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Admin & User Management
            </h1>
            <p className="text-gray-500">
              View and manage all system administrators and users
            </p>
          </div>
        </motion.div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="relative w-full md:w-64">
            <input
              type="text"
              placeholder="Search users..."
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <FiSearch className="absolute left-3 top-2.5 text-gray-400" />
          </div>
          <motion.button
            onClick={fetchAdmins}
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
          <>
            <AnimatePresence>
              {details && (
                <motion.div
                  className="bg-white rounded-xl shadow-md overflow-hidden"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="p-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-semibold">
                        Details for {details.user.first_name}{" "}
                        {details.user.last_name}
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="bg-white bg-opacity-20 px-2 py-0.5 rounded-full text-xs">
                          {details.user.is_admin ? "Admin" : "User"}
                        </span>
                        <span className="bg-white bg-opacity-20 px-2 py-0.5 rounded-full text-xs">
                          {details.user.company || "No company"}
                        </span>
                      </div>
                    </div>
                    <p className="text-blue-100">{details.user.email}</p>
                  </div>

                  <div className="p-6 space-y-6">
                    <div className="detail-section">
                      <div
                        className="flex items-center justify-between cursor-pointer mb-3"
                        onClick={() => toggleSection("subUsers")}
                      >
                        <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                          <FiUsers className="text-indigo-600" />
                          Sub Users ({details.subUsers.length})
                        </h3>
                        {expandedSections.subUsers ? (
                          <FiChevronUp />
                        ) : (
                          <FiChevronDown />
                        )}
                      </div>
                      {expandedSections.subUsers && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="bg-gray-50 rounded-lg p-4"
                        >
                          {details.subUsers.length > 0 ? (
                            <ul className="divide-y divide-gray-200">
                              {details.subUsers.map((u) => (
                                <motion.li
                                  key={u.id}
                                  className="py-2"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                                      <FiUser className="text-indigo-600 text-sm" />
                                    </div>
                                    <div>
                                      <p className="font-medium text-gray-800">
                                        {u.first_name} {u.last_name}
                                      </p>
                                      <p className="text-sm text-gray-500">
                                        {u.email}
                                      </p>
                                    </div>
                                  </div>
                                </motion.li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-gray-500 text-sm">
                              No sub-users found
                            </p>
                          )}
                        </motion.div>
                      )}
                    </div>

                    <div className="detail-section">
                      <div
                        className="flex items-center justify-between cursor-pointer mb-3"
                        onClick={() => toggleSection("creditLogs")}
                      >
                        <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                          <FiCreditCard className="text-indigo-600" />
                          Credit Usage ({details.creditLogs.length})
                        </h3>
                        {expandedSections.creditLogs ? (
                          <FiChevronUp />
                        ) : (
                          <FiChevronDown />
                        )}
                      </div>
                      {expandedSections.creditLogs && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="bg-gray-50 rounded-lg p-4"
                        >
                          {details.creditLogs.length > 0 ? (
                            <ul className="divide-y divide-gray-200">
                              {details.creditLogs.map((log, i) => (
                                <motion.li
                                  key={i}
                                  className="py-2"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                >
                                  <div className="flex justify-between">
                                    <div>
                                      <p className="font-medium text-gray-800 capitalize">
                                        {log.feature.replace(/_/g, " ")}
                                      </p>
                                      <p className="text-sm text-gray-500">
                                        {new Date(log.used_at).toLocaleString()}
                                      </p>
                                    </div>
                                    <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-full text-sm">
                                      {log.credits_used} credits
                                    </span>
                                  </div>
                                </motion.li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-gray-500 text-sm">
                              No credit logs found
                            </p>
                          )}
                        </motion.div>
                      )}
                    </div>

                    <div className="detail-section">
                      <div
                        className="flex items-center justify-between cursor-pointer mb-3"
                        onClick={() => toggleSection("cleanerFiles")}
                      >
                        <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                          <FiFileText className="text-indigo-600" />
                          Cleaner Files ({details.cleanerFiles.length})
                        </h3>
                        {expandedSections.cleanerFiles ? (
                          <FiChevronUp />
                        ) : (
                          <FiChevronDown />
                        )}
                      </div>
                      {expandedSections.cleanerFiles && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="bg-gray-50 rounded-lg p-4"
                        >
                          {details.cleanerFiles.length > 0 ? (
                            <ul className="divide-y divide-gray-200">
                              {details.cleanerFiles.map((f, i) => (
                                <motion.li
                                  key={i}
                                  className="py-2"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                >
                                  <div className="flex justify-between">
                                    <div>
                                      <p className="font-medium text-gray-800">
                                        {f.file_name}
                                      </p>
                                      <p className="text-sm text-gray-500">
                                        {new Date(
                                          f.uploaded_at
                                        ).toLocaleString()}{" "}
                                        •{" "}
                                        {f.file_size
                                          ? (f.file_size / 1024).toFixed(2) +
                                            " KB"
                                          : "N/A"}
                                      </p>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-sm capitalize ${
                                        f.file_status === "completed"
                                          ? "bg-green-100 text-green-800"
                                          : f.file_status === "processing"
                                          ? "bg-yellow-100 text-yellow-800"
                                          : "bg-gray-100 text-gray-800"
                                      }`}
                                    >
                                      {f.file_status}
                                    </span>
                                  </div>
                                </motion.li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-gray-500 text-sm">
                              No cleaner files found
                            </p>
                          )}
                        </motion.div>
                      )}
                    </div>

                    <div className="detail-section">
                      <div
                        className="flex items-center justify-between cursor-pointer mb-3"
                        onClick={() => toggleSection("finderLogs")}
                      >
                        <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                          <FiMail className="text-indigo-600" />
                          Email Finder Logs ({details.finderLogs.length})
                        </h3>
                        {expandedSections.finderLogs ? (
                          <FiChevronUp />
                        ) : (
                          <FiChevronDown />
                        )}
                      </div>
                      {expandedSections.finderLogs && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="bg-gray-50 rounded-lg p-4"
                        >
                          {details.finderLogs.length > 0 ? (
                            <ul className="divide-y divide-gray-200">
                              {details.finderLogs.map((f, i) => (
                                <motion.li
                                  key={i}
                                  className="py-2"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                >
                                  <div className="flex justify-between">
                                    <div>
                                      <p className="font-medium text-gray-800">
                                        {f.found_email}
                                      </p>
                                      <p className="text-sm text-gray-500">
                                        {f.domain} •{" "}
                                        {new Date(
                                          f.searched_at
                                        ).toLocaleString()}
                                      </p>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-sm capitalize ${
                                        f.status === "found"
                                          ? "bg-green-100 text-green-800"
                                          : f.status === "not_found"
                                          ? "bg-red-100 text-red-800"
                                          : "bg-gray-100 text-gray-800"
                                      }`}
                                    >
                                      {f.status}
                                    </span>
                                  </div>
                                </motion.li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-gray-500 text-sm">
                              No finder logs found
                            </p>
                          )}
                        </motion.div>
                      )}
                    </div>

                    <div className="detail-section">
                      <div
                        className="flex items-center justify-between cursor-pointer mb-3"
                        onClick={() => toggleSection("verifierLogs")}
                      >
                        <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                          <FiCheckCircle className="text-indigo-600" />
                          Email Verifier Logs ({details.verifierLogs.length})
                        </h3>
                        {expandedSections.verifierLogs ? (
                          <FiChevronUp />
                        ) : (
                          <FiChevronDown />
                        )}
                      </div>
                      {expandedSections.verifierLogs && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="bg-gray-50 rounded-lg p-4"
                        >
                          {details.verifierLogs.length > 0 ? (
                            <ul className="divide-y divide-gray-200">
                              {details.verifierLogs.map((v, i) => (
                                <motion.li
                                  key={i}
                                  className="py-2"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                >
                                  <div className="flex justify-between">
                                    <div>
                                      <p className="font-medium text-gray-800">
                                        {v.email}
                                      </p>
                                      <p className="text-sm text-gray-500">
                                        {new Date(
                                          v.verified_at
                                        ).toLocaleString()}
                                      </p>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-sm capitalize ${
                                        v.status === "valid"
                                          ? "bg-green-100 text-green-800"
                                          : v.status === "invalid"
                                          ? "bg-red-100 text-red-800"
                                          : "bg-gray-100 text-gray-800"
                                      }`}
                                    >
                                      {v.status}
                                    </span>
                                  </div>
                                </motion.li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-gray-500 text-sm">
                              No verifier logs found
                            </p>
                          )}
                        </motion.div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAdmins.length > 0 ? (
                filteredAdmins.map((admin) => (
                  <motion.div
                    key={admin.id}
                    className="user-card"
                    whileHover={{ y: -5 }}
                  >
                    <div
                      onClick={() => fetchUserDetails(admin.id)}
                      className={`bg-white rounded-xl shadow-md p-6 cursor-pointer transition-all ${
                        selectedUser === admin.id
                          ? "ring-2 ring-indigo-500"
                          : "hover:shadow-lg"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                          <FiUser className="text-indigo-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-gray-800">
                            {admin.first_name} {admin.last_name}
                            {admin.is_admin && (
                              <span className="ml-2 bg-indigo-100 text-indigo-800 text-xs font-medium px-2 py-0.5 rounded-full">
                                Admin
                              </span>
                            )}
                          </h3>
                          <p className="text-sm text-gray-600">{admin.email}</p>
                          {admin.company && (
                            <p className="text-sm text-gray-500 mt-1">
                              <span className="font-medium">Company:</span>{" "}
                              {admin.company}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                              <FiUsers className="text-gray-400" />
                              <span>{admin.sub_user_count} sub-users</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                              <FiCreditCard className="text-gray-400" />
                              <span>{admin.total_credits} credits</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <svg
                    className="mx-auto h-16 w-16 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  <h3 className="mt-4 text-lg font-medium text-gray-700">
                    No users found
                  </h3>
                  <p className="mt-1 text-gray-500">
                    {searchTerm
                      ? "Try a different search term"
                      : "No users in the system yet"}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Tooltip id="user-tooltip" place="top" effect="solid" />
    </motion.div>
  );
};

export default SuperadminUsers;
