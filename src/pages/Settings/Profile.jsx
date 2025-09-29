import React, { useEffect, useState, useRef } from "react";
import {
  User,
  Mail,
  Briefcase,
  Phone,
  Trash2,
  AlertTriangle,
  Loader2,
  Check,
  Save,
  Shield,
  KeyRound,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import API from "../../utils/api";
import anime from "animejs";

const Profile = () => {
  const [userId, setUserId] = useState(null);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    title: "",
    phone: "",
  });

  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("user"));
        const userId = user?.id;
        if (!userId) throw new Error("User not logged in");

        setUserId(userId);

        const { data } = await API.post(
          "/settings/get-profile",
          { userId },
          { withCredentials: true }
        );
        setForm(data);
      } catch (err) {
        console.error("Profile fetch error:", err);
        alert("Failed to load profile");
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSaveSuccess(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.put(
        "/settings/update-profile",
        { userId, ...form },
        { withCredentials: true }
      );
      setSaveSuccess(true);

      // Animate success state
      anime({
        targets: ".save-button",
        scale: [1, 1.05, 1],
        backgroundColor: "#10B981",
        duration: 800,
        easing: "easeInOutQuad",
      });

      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete your account? This cannot be undone."
      )
    )
      return;
    setDeleteLoading(true);
    try {
      await API.delete("/settings/delete-account", {
        data: { userId },
        withCredentials: true,
      });
      alert("Account deleted");
      localStorage.clear();
      window.location.href = "/signup";
    } catch (err) {
      alert("Failed to delete account");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-8"
    >
      {/* Header */}
      <motion.div
        className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100/50"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-md">
          <User className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Your Profile</h2>
          <p className="text-sm text-gray-600">
            Manage your personal information
          </p>
        </div>
      </motion.div>

      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Name Fields */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-500" />
              First Name
            </label>
            <div className="relative">
              <input
                name="first_name"
                type="text"
                className="w-full border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm hover:shadow-md text-gray-700"
                value={form.first_name || ""}
                onChange={handleChange}
                placeholder="Enter your first name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Last Name
            </label>
            <div className="relative">
              <input
                name="last_name"
                type="text"
                className="w-full border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm hover:shadow-md text-gray-700"
                value={form.last_name || ""}
                onChange={handleChange}
                placeholder="Enter your last name"
              />
            </div>
          </div>
        </motion.div>

        {/* Email Field */}
        <motion.div
          className="space-y-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-500" />
            Current Email
          </label>
          <input
            type="text"
            className="w-full border border-gray-200 bg-gray-50/50 rounded-xl px-4 py-3.5 text-gray-600 cursor-not-allowed"
            value={form.email || ""}
            readOnly
          />
          <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
        </motion.div>

        {/* Title & Phone */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-500" />
              Title (Optional)
            </label>
            <input
              name="title"
              type="text"
              className="w-full border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm hover:shadow-md text-gray-700"
              value={form.title || ""}
              onChange={handleChange}
              placeholder="e.g., Software Engineer"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
              <Phone className="w-4 h-4 text-blue-500" />
              Phone Number (Optional)
            </label>
            <input
              name="phone"
              type="text"
              className="w-full border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm hover:shadow-md text-gray-700"
              value={form.phone || ""}
              onChange={handleChange}
              placeholder="+1 (555) 000-0000"
            />
          </div>
        </motion.div>

        {/* Save Button */}
        <motion.div
          className="pt-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <motion.button
            type="submit"
            disabled={loading}
            className="save-button flex items-center gap-2 px-6 py-3.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-medium transition-all shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-70 disabled:cursor-not-allowed"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving...
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-5 h-5" />
                Saved Successfully
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save Changes
              </>
            )}
          </motion.button>
        </motion.div>
      </form>

      {/* Delete Account Section
      <motion.div
        className="border-t border-gray-200 pt-8 mt-8"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <div className="flex items-center gap-3 text-red-600 mb-4 p-4 bg-red-50/50 rounded-2xl border border-red-100">
          <AlertTriangle className="w-5 h-5" />
          <h3 className="font-semibold">Danger Zone</h3>
        </div>
        <p className="text-sm text-gray-600 mb-6 px-4">
          This will permanently close your account. This process may take
          several hours to complete and cannot be stopped once initiated.
        </p>
        <motion.button
          onClick={handleDelete}
          disabled={deleteLoading}
          className="flex items-center gap-2 px-5 py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-medium transition-all border border-red-200 ml-4"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {deleteLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
          Delete Account
        </motion.button>
      </motion.div> */}
    </motion.div>
  );
};

export default Profile;
