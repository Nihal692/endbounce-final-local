import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Smartphone,
  Mail,
  Shield,
  RotateCw,
  Loader2,
  CheckCircle,
  ArrowRight,
  XCircle,
  Fingerprint,
  Stars,
} from "lucide-react";
import API from "../utils/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { getCookie } from "../utils/cookies";
import { AuroraBackground } from "../components/ui/aurora-background";
import { AnimatedGradientBorder } from "../components/ui/animated-gradient-border";
import { Meteors } from "../components/ui/meteors";
import { useAuth } from "../context/AuthContext";

const TwoFactorLogin = () => {
  const navigate = useNavigate();
  const [otp, setOtp] = useState("");
  const [pendingUser, setPendingUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isHoveringButton, setIsHoveringButton] = useState(false);
  const { login } = useAuth();

  const floatingShapes = [
    {
      id: 1,
      top: "10%",
      left: "5%",
      size: "w-16 h-16",
      color: "from-blue-400/20 to-indigo-400/20",
    },
    {
      id: 2,
      top: "25%",
      right: "8%",
      size: "w-24 h-24",
      color: "from-purple-400/20 to-pink-400/20",
    },
    {
      id: 3,
      bottom: "15%",
      left: "7%",
      size: "w-20 h-20",
      color: "from-green-400/20 to-teal-400/20",
    },
    {
      id: 4,
      bottom: "30%",
      right: "12%",
      size: "w-12 h-12",
      color: "from-yellow-400/20 to-orange-400/20",
    },
  ];

  useEffect(() => {
    const stored = localStorage.getItem("pendingUser");
    if (stored) {
      setPendingUser(JSON.parse(stored));
    } else {
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(
        () => setResendCooldown(resendCooldown - 1),
        1000
      );
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const verifyOTP = async () => {
    if (!pendingUser || !otp) return;

    setLoading(true);
    setError("");

    try {
      const endpoint =
        pendingUser.method === "totp"
          ? "/2fa/verify-totp"
          : "/2fa/verify-email-otp";

      const payload =
        pendingUser.method === "totp"
          ? { userId: pendingUser.id, token: otp }
          : { userId: pendingUser.id, otp };

      const response = await API.post(endpoint, payload, {
        withCredentials: true,
      });

      if (response.data.success) {
        toast.success("2FA verification successful!");
        const user = response.data.user;

        // ✅ Update AuthContext (this also handles localStorage + expiry)
        login(user);

        // Clear pending user
        localStorage.removeItem("pendingUser");

        setTimeout(() => {
          navigate(user.role === "superadmin" ? "/superadmin" : "/dashboard");
        }, 500);
      } else {
        setError("Invalid verification code");
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const resendEmailOTP = async () => {
    if (resendCooldown > 0) return;

    setResendLoading(true);
    try {
      await API.post("/2fa/send-email-otp", {
        userId: pendingUser.id,
        email: pendingUser.email,
      });
      toast.success("New verification code sent to your email");
      setResendCooldown(30);
    } catch {
      toast.error("Failed to resend code");
    } finally {
      setResendLoading(false);
    }
  };

  if (!pendingUser) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      {floatingShapes.map((shape) => (
        <motion.div
          key={shape.id}
          className={`absolute rounded-full bg-gradient-to-br blur-xl ${
            shape.color
          } ${shape.size} ${shape.top} ${shape.left || ""} ${
            shape.right || ""
          } ${shape.bottom || ""}`}
          initial={{ y: 0, rotate: 0 }}
          animate={{
            y: [0, -40, 0],
            rotate: [0, 180, 360],
            opacity: [0.8, 1, 0.8],
          }}
          transition={{
            duration: Math.random() * 15 + 15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Aurora background effect */}
      <AuroraBackground>
        {/* Main card container */}
        <motion.div
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden relative z-10 border border-gray-200"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          {/* Decorative header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white relative overflow-hidden">
            {/* Meteor effects */}
            <Meteors number={5} className="z-0" />

            <div className="relative z-10">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-blue-100 hover:text-white transition-colors mb-6 group"
              >
                <motion.div
                  whileHover={{ x: -3 }}
                  transition={{ type: "spring", stiffness: 500 }}
                  className="flex items-center"
                >
                  <ArrowRight className="w-5 h-5 transform rotate-180 group-hover:-translate-x-1 transition-transform" />
                  Back
                </motion.div>
              </button>

              <div className="flex items-center gap-4">
                <AnimatedGradientBorder
                  borderRadius="100%"
                  className="w-12 h-12"
                >
                  <div className="w-full h-full rounded-full bg-white/10 flex items-center justify-center">
                    <Shield size={24} className="text-white" />
                  </div>
                </AnimatedGradientBorder>
                <h2 className="text-2xl font-bold">
                  Two-Factor Authentication
                </h2>
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="flex flex-col items-center mb-6">
              <p className="text-gray-500 text-center">
                {pendingUser.method === "totp"
                  ? "Enter the code from your authenticator app"
                  : "Enter the verification code sent to your email"}
              </p>
            </div>

            <div className="space-y-5">
              <AnimatedGradientBorder borderRadius="0.75rem">
                <div className="flex items-center justify-center gap-3 p-4 bg-gray-50 rounded-lg">
                  {pendingUser.method === "totp" ? (
                    <>
                      <Smartphone className="w-6 h-6 text-blue-600" />
                      <span className="font-medium">Authenticator App</span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-6 h-6 text-blue-600" />
                      <span className="font-medium">Email Verification</span>
                    </>
                  )}
                </div>
              </AnimatedGradientBorder>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Verification Code
                </label>
                <AnimatedGradientBorder borderRadius="0.75rem">
                  <input
                    type="text"
                    placeholder="Enter 6-digit code"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className="w-full bg-transparent rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    autoFocus
                  />
                </AnimatedGradientBorder>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    className="p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center gap-2"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <XCircle className="w-4 h-4" />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                onClick={verifyOTP}
                disabled={loading || !otp}
                className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg font-medium transition-all relative overflow-hidden group ${
                  loading || !otp
                    ? "bg-gray-200 text-gray-500"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg"
                }`}
                whileHover={{ scale: loading || !otp ? 1 : 1.01 }}
                whileTap={{ scale: loading || !otp ? 1 : 0.99 }}
                onHoverStart={() => setIsHoveringButton(true)}
                onHoverEnd={() => setIsHoveringButton(false)}
              >
                <span className="absolute inset-0 bg-gradient-to-r from-blue-700 to-indigo-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                <span className="absolute inset-0 flex items-center justify-center">
                  {isHoveringButton && !loading && (
                    <Stars
                      size={24}
                      className="text-white/30 animate-ping"
                      style={{
                        position: "absolute",
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                      }}
                    />
                  )}
                </span>
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin relative" />
                ) : (
                  <>
                    <Fingerprint className="w-5 h-5 relative" />
                    <span className="relative">Verify & Continue</span>
                    <ArrowRight className="w-5 h-5 relative" />
                  </>
                )}
              </motion.button>

              {pendingUser.method === "email" && (
                <div className="text-center">
                  <button
                    onClick={resendEmailOTP}
                    disabled={resendLoading || resendCooldown > 0}
                    className="text-sm text-blue-600 hover:text-blue-800 flex items-center justify-center gap-1 mx-auto"
                  >
                    {resendLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RotateCw className="w-4 h-4" />
                    )}
                    {resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : "Resend Code"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-50 px-8 py-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Having trouble? Contact our{" "}
              <a href="/support" className="text-blue-600 hover:underline">
                support team
              </a>
            </p>
          </div>
        </motion.div>
      </AuroraBackground>
    </div>
  );
};

export default TwoFactorLogin;
