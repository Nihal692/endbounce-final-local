import React, { useState, useRef } from "react";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  Loader2,
  XCircle,
  Key,
  Shield,
} from "lucide-react";
import API from "../../utils/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import anime from "animejs";

const Password = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const containerRef = useRef(null);

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setErrorMsg("New passwords do not match");
      toast.error("New passwords do not match");
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg("New password cannot be the same as the current password");
      toast.error("New password cannot be the same as the current password");
      return;
    }

    try {
      setLoading(true);

      const user = JSON.parse(localStorage.getItem("user"));
      const userId = user?.id;

      if (!userId) {
        toast.error("User not found. Please log in again.");
        return;
      }

      const res = await API.post(
        "/settings/change-password",
        {
          userId,
          currentPassword,
          newPassword,
        },
        { withCredentials: true }
      );

      if (res.data.success) {
        setErrorMsg("");
        toast.success("Password updated successfully");
        setSuccess(true);

        // Animate success
        anime({
          targets: ".password-success",
          scale: [0.9, 1.05, 1],
          opacity: [0, 1],
          duration: 800,
          easing: "easeOutElastic(1, .8)",
        });

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setSuccess(false), 3000);
      } else {
        toast.error(res.data.error || "Something went wrong");
      }
    } catch (err) {
      console.error("Error in password change:", err);
      const backendError =
        err.response?.data?.error || "❌ Error updating password";
      setErrorMsg(backendError);
      toast.error(backendError);
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords({
      ...showPasswords,
      [field]: !showPasswords[field],
    });
  };

  const passwordStrength = {
    hasMinLength: newPassword.length >= 8,
    hasUpperCase: /[A-Z]/.test(newPassword),
    hasNumber: /\d/.test(newPassword),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
  };

  const strengthScore = Object.values(passwordStrength).filter(Boolean).length;
  const strengthLabel =
    strengthScore < 2 ? "Weak" : strengthScore < 4 ? "Medium" : "Strong";
  const strengthColor =
    strengthScore < 2 ? "red" : strengthScore < 4 ? "yellow" : "green";

  return (
    <motion.div
      ref={containerRef}
      className="space-y-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Header */}
      <motion.div
        className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100/50"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-md">
          <Key className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Change Password</h2>
          <p className="text-sm text-gray-600">
            Secure your account with a new password
          </p>
        </div>
      </motion.div>

      <form onSubmit={handlePasswordChange} className="space-y-6">
        {/* Current Password */}
        <motion.div
          className="space-y-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-500" />
            Current Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-white-400">
              <Shield className="w-5 h-5 text-black-900" />
            </div>
            <input
              type={showPasswords.current ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full pl-10 pr-10 py-3.5 border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900"
              required
              placeholder="Enter your current password"
            />
            <motion.button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => togglePasswordVisibility("current")}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {showPasswords.current ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* New Password */}
        <motion.div
          className="space-y-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
            <Key className="w-4 h-4 text-blue-500" />
            New Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Lock className="w-5 h-5" />
            </div>
            <input
              type={showPasswords.new ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full pl-10 pr-10 py-3.5 border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900"
              required
              placeholder="Create a new password"
            />
            <motion.button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => togglePasswordVisibility("new")}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {showPasswords.new ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </motion.button>
          </div>

          {newPassword && (
            <motion.div
              className="mt-4 p-4 bg-gray-50/50 rounded-xl border border-gray-200"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">
                  Password strength
                </span>
                <span
                  className={`text-sm font-medium ${
                    strengthColor === "red"
                      ? "text-red-600"
                      : strengthColor === "yellow"
                      ? "text-yellow-600"
                      : "text-green-600"
                  }`}
                >
                  {strengthLabel}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                <div
                  className={`h-2 rounded-full transition-all duration-500 ${
                    strengthColor === "red"
                      ? "bg-red-500"
                      : strengthColor === "yellow"
                      ? "bg-yellow-500"
                      : "bg-green-500"
                  }`}
                  style={{
                    width: `${(strengthScore / 4) * 100}%`,
                  }}
                ></div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(passwordStrength).map(([key, met]) => (
                  <div key={key} className="flex items-center gap-2">
                    {met ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-gray-600">
                      {key
                        .replace("has", "")
                        .replace(/([A-Z])/g, " $1")
                        .trim()}
                      {key === "hasMinLength" && " (8+)"}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Confirm Password */}
        <motion.div
          className="space-y-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-500" />
            Confirm New Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Shield className="w-5 h-5" />
            </div>
            <input
              type={showPasswords.confirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full pl-10 pr-10 py-3.5 border border-gray-200 bg-white/80 backdrop-blur-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900"
              required
              placeholder="Confirm your new password"
            />
            <motion.button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => togglePasswordVisibility("confirm")}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {showPasswords.confirm ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </motion.button>
          </div>
        </motion.div>

        {errorMsg && (
          <motion.div
            className="p-4 bg-red-50 border border-red-200 rounded-xl"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-sm text-red-600 flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              {errorMsg}
            </p>
          </motion.div>
        )}

        <motion.div
          className="pt-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <motion.button
            type="submit"
            disabled={loading || success}
            className="password-success w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl font-medium transition-all disabled:opacity-70 disabled:cursor-not-allowed bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl"
            whileHover={{ scale: loading || success ? 1 : 1.02 }}
            whileTap={{ scale: loading || success ? 1 : 0.98 }}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Updating Password...
              </>
            ) : success ? (
              <>
                <CheckCircle className="w-5 h-5" />
                Password Updated
              </>
            ) : (
              <>
                <Key className="w-5 h-5" />
                Change Password
              </>
            )}
          </motion.button>
        </motion.div>
      </form>
    </motion.div>
  );
};

export default Password;
