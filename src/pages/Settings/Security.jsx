import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  Lock,
  Mail,
  Smartphone,
  QrCode,
  CheckCircle,
  Loader2,
  ArrowRight,
  XCircle,
  AlertTriangle,
  Key,
  Eye,
  EyeOff,
} from "lucide-react";
import API from "../../utils/api";
import { motion, AnimatePresence } from "framer-motion";
import anime from "animejs";

const SecuritySettings = () => {
  const [userId, setUserId] = useState(null);
  const [email, setEmail] = useState("");

  const [method, setMethod] = useState("none");
  const [qrCode, setQrCode] = useState(null);
  const [otp, setOtp] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState({
    totp: false,
    email: false,
    verify: false,
    disable: false,
  });
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const containerRef = useRef(null);

  const fetchStatus = async (uid) => {
    try {
      const { data } = await API.post("/settings/get-profile", { userId: uid });
      setMethod(data.two_fa_method || "none");
    } catch (err) {
      console.error("Failed to fetch current 2FA status");
    }
  };

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user?.id) {
      setUserId(user.id);
      setEmail(user.email);
      fetchStatus(user.id);
    }
  }, []);

  const handleEnableTOTP = async () => {
    setLoading({ ...loading, totp: true });
    try {
      setOtp("");
      setErrorMsg("");
      setQrCode(null);
      const user = JSON.parse(localStorage.getItem("user"));

      const { data } = await API.post(
        "/2fa/generate-totp",
        {},
        { withCredentials: true } // session-based, no manual userId/email
      );

      setQrCode(data.qrImage);
      setMethod("totp"); // set only after success
      setStatusMsg(
        "Scan this QR code with Microsoft Authenticator to complete setup."
      );
    } catch (err) {
      console.error(
        "❌ QR generation error:",
        err?.response?.data || err.message
      );
      alert("Failed to generate QR code");
    } finally {
      setLoading({ ...loading, totp: false });
    }
  };

  const verifyTOTP = async () => {
    if (!otp) return;
    setLoading({ ...loading, verify: true });
    try {
      await API.post("/2fa/verify-totp", { token: otp, userId });
      setStatusMsg("✅ TOTP successfully verified and enabled!");
      setErrorMsg("");
      setOtp("");
      setQrCode(null);
      fetchStatus(userId);
    } catch (err) {
      setErrorMsg("❌ Invalid verification code. Please try again.");
      setOtp("");
    } finally {
      setLoading({ ...loading, verify: false });
    }
  };

  const handleEnableEmail = async () => {
    setLoading({ ...loading, email: true });
    try {
      setOtp("");
      setErrorMsg("");
      setQrCode(null);
      await API.post(
        "/2fa/send-email-otp",
        { userId, purpose: "setup" },
        { withCredentials: true }
      );
      setMethod("email"); // after success
      setStatusMsg(
        `Verification code sent to ${email}. Enter it below to complete setup.`
      );
    } catch {
      alert("Failed to send email verification");
    } finally {
      setLoading({ ...loading, email: false });
    }
  };

  const verifyEmailOtp = async () => {
    if (!otp) return;
    setLoading({ ...loading, verify: true });
    try {
      const { data } = await API.post("/2fa/verify-email-otp", { otp, userId });
      setStatusMsg(
        data.message || "✅ Email verification successful! 2FA is now enabled."
      );
      setErrorMsg("");
      setOtp("");
      fetchStatus(userId);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error ||
          "❌ Invalid or expired verification code. Please try again."
      );
      setStatusMsg("");
      setOtp("");
    } finally {
      setLoading({ ...loading, verify: false });
    }
  };

  const handleDisable2FA = async () => {
    setLoading({ ...loading, disable: true });
    try {
      await API.post("/2fa/disable-2fa", {}, { withCredentials: true });
      setMethod("none");
      setStatusMsg("Two-factor authentication has been disabled.");
      setQrCode(null);
      setOtp("");
      setShowDisableConfirm(false);
    } catch (err) {
      alert("Failed to disable 2FA");
    } finally {
      setLoading({ ...loading, disable: false });
    }
  };

  const getStatusBadge = () => {
    const baseClasses =
      "inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium";

    if (method === "none") {
      return (
        <span
          className={`${baseClasses} bg-red-100 text-red-800 border border-red-200`}
        >
          <Lock className="w-3 h-3 mr-1" />
          Not Enabled
        </span>
      );
    }

    return (
      <span
        className={`${baseClasses} bg-green-100 text-green-800 border border-green-200`}
      >
        <CheckCircle className="w-3 h-3 mr-1" />
        {method === "totp" ? "Authenticator App" : "Email OTP"} Enabled
      </span>
    );
  };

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
          <Shield className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Security Settings
          </h2>
          <p className="text-sm text-gray-600">Enhance your account security</p>
        </div>
      </motion.div>

      {/* 2FA Status Card */}
      <motion.div
        className="bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg mb-1">
              <Lock className="w-5 h-5 text-blue-500" />
              Two-Factor Authentication
            </h3>
            <p className="text-sm text-gray-600">
              Add an extra layer of security to your account
            </p>
          </div>
          {getStatusBadge()}
        </div>

        {method !== "none" && (
          <div className="mt-6">
            <motion.button
              onClick={() => setShowDisableConfirm(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all border border-red-200"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <XCircle className="w-4 h-4" />
              Disable 2FA
            </motion.button>

            <AnimatePresence>
              {showDisableConfirm && (
                <motion.div
                  className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-medium text-red-800">
                        Are you sure?
                      </h4>
                      <p className="text-sm text-red-600 mt-1">
                        Disabling 2FA will make your account less secure. This
                        action cannot be undone.
                      </p>
                      <div className="flex gap-3 mt-3">
                        <motion.button
                          onClick={handleDisable2FA}
                          disabled={loading.disable}
                          className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm hover:bg-red-700 transition-all flex items-center gap-2"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {loading.disable && (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          )}
                          Confirm Disable
                        </motion.button>
                        <motion.button
                          onClick={() => setShowDisableConfirm(false)}
                          className="px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-xl text-sm hover:bg-gray-50 transition-all"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          Cancel
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {method !== "totp" && (
            <motion.button
              onClick={handleEnableTOTP}
              disabled={loading.totp}
              className={`flex items-center justify-between p-5 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50/50 transition-all ${
                loading.totp
                  ? "opacity-70 cursor-not-allowed"
                  : "cursor-pointer"
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-blue-100 rounded-xl">
                  <Smartphone className="w-6 h-6 text-blue-600" />
                </div>
                <div className="text-left">
                  <h4 className="font-semibold text-gray-800">
                    Authenticator App
                  </h4>
                  <p className="text-xs text-gray-500 mt-1">
                    Microsoft Authenticator
                  </p>
                </div>
              </div>
              {loading.totp ? (
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              ) : (
                <ArrowRight className="w-5 h-5 text-gray-400" />
              )}
            </motion.button>
          )}

          {method !== "email" && (
            <motion.button
              onClick={handleEnableEmail}
              disabled={loading.email}
              className={`flex items-center justify-between p-5 border border-gray-200 rounded-xl hover:border-indigo-300 hover:bg-indigo-50/50 transition-all ${
                loading.email
                  ? "opacity-70 cursor-not-allowed"
                  : "cursor-pointer"
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-indigo-100 rounded-xl">
                  <Mail className="w-6 h-6 text-indigo-600" />
                </div>
                <div className="text-left">
                  <h4 className="font-semibold text-gray-800">
                    Email Verification
                  </h4>
                  <p className="text-xs text-gray-500 mt-1">
                    One-time passcodes
                  </p>
                </div>
              </div>
              {loading.email ? (
                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              ) : (
                <ArrowRight className="w-5 h-5 text-gray-400" />
              )}
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* QR Code Verification */}
      {method === "totp" && qrCode && (
        <motion.div
          className="bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-blue-100 rounded-lg">
              <QrCode className="w-5 h-5 text-blue-600" />
            </div>
            <h3 className="font-bold text-gray-800 text-lg">
              Authenticator Setup
            </h3>
          </div>

          <p className="text-sm text-gray-600 mb-5">{statusMsg}</p>

          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-md">
              <img src={qrCode} alt="TOTP QR Code" className="w-48 h-48" />
            </div>

            <div className="flex-1 w-full space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Verification Code
                </label>
                {statusMsg && (
                  <p className="text-sm text-green-600 mb-2">{statusMsg}</p>
                )}
                {errorMsg && (
                  <p className="text-sm text-red-600 mb-2">{errorMsg}</p>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900 bg-white/80 backdrop-blur-sm"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </div>
              <motion.button
                onClick={verifyTOTP}
                disabled={loading.verify || otp.length !== 6}
                className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
                  loading.verify || otp.length !== 6
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-900 text-white shadow-lg"
                }`}
                whileHover={{ scale: loading.verify || !otp ? 1 : 1.02 }}
                whileTap={{ scale: loading.verify || !otp ? 1 : 0.98 }}
              >
                {loading.verify ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <CheckCircle className="w-5 h-5" />
                )}
                Verify and Enable
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Email OTP Verification */}
      {method === "email" && (
        <motion.div
          className="bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Mail className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="font-bold text-gray-800 text-lg">
              Email Verification
            </h3>
          </div>

          <p className="text-sm text-green-600 mb-5">{statusMsg}</p>

          <div className="max-w-md space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Verification Code
              </label>
              {errorMsg && (
                <p className="text-sm text-red-600 mb-2">{errorMsg}</p>
              )}
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-gray-900 bg-white/80 backdrop-blur-sm"
                placeholder="Enter 6-digit code"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
              />
            </div>
            <motion.button
              onClick={verifyEmailOtp}
              disabled={loading.verify || otp.length !== 6}
              className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
                loading.verify || otp.length !== 6
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg"
              }`}
              whileHover={{
                scale: loading.verify || otp.length !== 6 ? 1 : 1.02,
              }}
              whileTap={{
                scale: loading.verify || otp.length !== 6 ? 1 : 0.98,
              }}
            >
              {loading.verify ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <CheckCircle className="w-5 h-5" />
              )}
              Verify and Enable
            </motion.button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default SecuritySettings;
