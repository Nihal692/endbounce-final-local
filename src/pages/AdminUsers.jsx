import React, { useEffect, useState } from "react";
import API from "../utils/api";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import {
  FiUserPlus,
  FiUsers,
  FiCreditCard,
  FiRefreshCw,
  FiEdit,
  FiTrash2,
} from "react-icons/fi";
import { Tooltip } from "react-tooltip";
import anime from "animejs";

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    title: "",
    company: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [creditInfo, setCreditInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await API.get(`/admin/my-users/${currentUser.id}`);
      setUsers(res.data);
      animateUserCards();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCreditInfo = async () => {
    try {
      const res = await API.get(`/credits/${currentUser.id}`);
      setCreditInfo(res.data);
    } catch (err) {
      console.error("Failed to load credit info:", err);
    }
  };

  const animateUserCards = () => {
    anime({
      targets: ".user-card",
      translateY: [20, 0],
      opacity: [0, 1],
      duration: 600,
      delay: anime.stagger(100),
      easing: "easeOutExpo",
    });
  };

  const handleCreateUser = async () => {
    setError("");
    setIsCreating(true);

    const userDomain = newUser.email.split("@")[1];
    const adminDomain = currentUser.email.split("@")[1];

    if (userDomain !== adminDomain) {
      setError(`Email domain must be @${adminDomain}`);
      setIsCreating(false);

      // Error animation
      anime({
        targets: ".new-user-form",
        translateX: [0, 10, -10, 0],
        duration: 400,
        easing: "easeInOutSine",
      });
      return;
    }

    try {
      await API.post("/admin/create-user", {
        ...newUser,
        admin_id: currentUser.id,
      });

      // Success animation
      anime({
        targets: ".success-animation",
        scale: [1, 1.05, 1],
        backgroundColor: ["#f0fdf4", "#dcfce7", "#f0fdf4"],
        duration: 1000,
        easing: "easeInOutQuad",
      });

      setNewUser({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        title: "",
        company: "",
        phone: "",
      });
      fetchUsers();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to create user");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeactivateUser = (userId) => {
    setConfirmAction({ type: "deactivate", userId });
  };

  const handleReactivateUser = (userId) => {
    setConfirmAction({ type: "reactivate", userId });
  };

  useEffect(() => {
    if (currentUser?.id) {
      fetchUsers();
      fetchCreditInfo();
    }
  }, [currentUser]);

  const filteredUsers = users.filter(
    (user) =>
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${user.first_name} ${user.last_name}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  if (!currentUser)
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <motion.h2
            initial={{ y: -20 }}
            animate={{ y: 0 }}
            className="text-3xl font-bold text-gray-800 bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600"
          >
            User Management Dashboard
          </motion.h2>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <motion.button
              onClick={fetchUsers}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FiRefreshCw className={`${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </motion.button>
          </div>
        </div>

        {users.filter((u) => u.is_active).length >= 2 && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-2 rounded-lg mb-6 flex items-center">
            <svg
              className="w-5 h-5 text-yellow-500 mr-2"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9h2v4H9V9zm0 6h2v2H9v-2z" />
            </svg>
            <p className="text-sm font-medium">
              You’ve reached the maximum limit of <b>2 active sub-users</b>. You
              cannot create or reactivate more.
            </p>
          </div>
        )}

        {/* Credit Pool Cards */}
        {creditInfo && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-6 rounded-xl shadow-md border-l-4 border-indigo-500"
            >
              <div className="flex items-center gap-3 mb-2">
                <FiCreditCard className="text-indigo-500 text-xl" />
                <h3 className="text-gray-500 text-sm font-medium">
                  Total Credits
                </h3>
              </div>
              <p className="text-3xl font-bold text-gray-800">
                {creditInfo.total_credits}
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-6 rounded-xl shadow-md border-l-4 border-blue-500"
            >
              <div className="flex items-center gap-3 mb-2">
                <FiCreditCard className="text-blue-500 text-xl" />
                <h3 className="text-gray-500 text-sm font-medium">
                  Used Credits
                </h3>
              </div>
              <p className="text-3xl font-bold text-gray-800">
                {creditInfo.used_credits}
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-6 rounded-xl shadow-md border-l-4 border-green-500"
            >
              <div className="flex items-center gap-3 mb-2">
                <FiCreditCard className="text-green-500 text-xl" />
                <h3 className="text-gray-500 text-sm font-medium">
                  Remaining Credits
                </h3>
              </div>
              <p className="text-3xl font-bold text-green-600">
                {creditInfo.total_credits - creditInfo.used_credits}
              </p>
            </motion.div>
          </div>
        )}

        {/* User Creation Form */}
        {users.filter((u) => u.is_active).length < 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="new-user-form bg-white p-6 mb-8 rounded-xl shadow-md border border-gray-200"
          >
            <div className="flex items-center gap-3 mb-4">
              <FiUserPlus className="text-indigo-600 text-xl" />
              <h3 className="text-xl font-semibold text-gray-800">
                Create New User
              </h3>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-4 p-3 bg-red-50 text-red-600 text-gray-700 rounded-lg border border-red-200"
              >
                {error}
              </motion.div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {Object.keys(newUser).map((field) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    {field
                      .split("_")
                      .map(
                        (word) => word.charAt(0).toUpperCase() + word.slice(1)
                      )
                      .join(" ")}
                  </label>
                  <input
                    type={field === "password" ? "password" : "text"}
                    placeholder={`Enter ${field.replace("_", " ")}`}
                    value={newUser[field]}
                    onChange={(e) =>
                      setNewUser({ ...newUser, [field]: e.target.value })
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-black placeholder-gray-400"
                  />
                </div>
              ))}
            </div>

            <button
              onClick={handleCreateUser}
              disabled={isCreating}
              className="mt-2 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition-colors shadow-md"
            >
              {isCreating ? (
                <>
                  <FiRefreshCw className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <FiUserPlus />
                  Create User
                </>
              )}
            </button>
          </motion.div>
        )}

        {/* User List */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div className="flex items-center gap-3">
              <FiUsers className="text-indigo-600 text-xl" />
              <h3 className="text-xl font-semibold text-gray-800">
                Existing Users
              </h3>
              <span className="bg-indigo-100 text-indigo-800 text-sm font-medium px-2.5 py-0.5 rounded-full">
                {users.length} user{users.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="relative w-full md:w-64">
              <input
                type="text"
                placeholder="Search users..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <svg
                className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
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
              <h4 className="mt-4 text-lg font-medium text-gray-700">
                No users found
              </h4>
              <p className="mt-1 text-gray-500">
                {searchTerm
                  ? "Try a different search term"
                  : "Create your first sub-user"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((user) => (
                <motion.div
                  key={user.id}
                  id={`user-${user.id}`}
                  className="user-card bg-white p-4 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors shadow-sm"
                  whileHover={{ scale: 1.005 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex-shrink-0 h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                        <span className="text-indigo-600 font-medium text-lg">
                          {user.first_name.charAt(0)}
                          {user.last_name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {user.first_name} {user.last_name}
                          {user.id === currentUser.id && (
                            <span className="ml-2 bg-blue-100 text-blue-800 text-xs font-medium px-2 py-0.5 rounded">
                              You
                            </span>
                          )}
                        </h4>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        {user.title && (
                          <p className="text-xs text-gray-500 mt-1">
                            {user.title}{" "}
                            {user.company ? `at ${user.company}` : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {user.id !== currentUser.id && (
                        <>
                          {user.is_active ? (
                            <button
                              onClick={() => handleDeactivateUser(user.id)}
                              className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                              data-tooltip-id="actions-tooltip"
                              data-tooltip-content="Deactivate user"
                            >
                              <FiTrash2 />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleReactivateUser(user.id)}
                              disabled={
                                users.filter((u) => u.is_active).length >= 2
                              }
                              className={`p-2 rounded-full transition-colors ${
                                users.filter((u) => u.is_active).length >= 2
                                  ? "text-gray-400 cursor-not-allowed"
                                  : "text-green-600 hover:text-green-800 hover:bg-green-50"
                              }`}
                              data-tooltip-id="actions-tooltip"
                              data-tooltip-content="Reactivate user"
                            >
                              ♻️
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ✅ Custom Confirm Modal */}
      {confirmAction && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-xl shadow-lg max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              {confirmAction.type === "deactivate"
                ? "Deactivate User"
                : "Reactivate User"}
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to {confirmAction.type} this user?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    if (confirmAction.type === "deactivate") {
                      await API.patch(
                        `/admin/users/${confirmAction.userId}/deactivate`
                      );
                    } else {
                      await API.patch(
                        `/admin/users/${confirmAction.userId}/reactivate`,
                        {
                          admin_id: currentUser.id,
                        }
                      );
                    }
                    fetchUsers();
                    setConfirmAction(null);
                  } catch (err) {
                    console.error("Action failed:", err);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-white ${
                  confirmAction.type === "deactivate"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <Tooltip id="actions-tooltip" place="top" effect="solid" />
    </motion.div>
  );
};

export default AdminUsers;
