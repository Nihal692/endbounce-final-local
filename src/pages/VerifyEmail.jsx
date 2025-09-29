import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  RotateCw,
  Check,
  ArrowLeft,
  Shield,
  Fingerprint,
  ArrowRight,
  Stars,
  CheckCircle,
  XCircle,
} from "lucide-react";
import API from "../utils/api";
import { getCookie } from "../utils/cookies";
import { toast } from "sonner";
import { AuroraBackground } from "../components/ui/aurora-background";
import { AnimatedGradientBorder } from "../components/ui/animated-gradient-border";
import { Meteors } from "../components/ui/meteors";

export default function VerifyEmail() {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [isHoveringButton, setIsHoveringButton] = useState(false);
  const navigate = useNavigate();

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

  const [sessionEmail, setSessionEmail] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await API.get("/auth/me", { withCredentials: true });
        if (res.data?.user?.email) {
          setSessionEmail(res.data.user.email);
        }
      } catch (err) {
        console.error("Failed to fetch session user:", err);
      }
    })();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleVerify = async () => {
    setError("");
    if (!otp || otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP");
      return;
    }

    try {
      setIsVerifying(true);
      const res = await API.post(
        "/auth/verify-otp",
        { email: sessionEmail, otp }, // 👈 no email here
        { withCredentials: true }
      );

      setResendMessage(res.data.message);
      toast.success("Email verified successfully!");
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Verification failed. Please try again."
      );
      toast.error(err?.response?.data?.message || "Verification failed");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setIsResending(true);

      const res = await API.post(
        "/auth/resend-otp",
        { email: sessionEmail }, // 👈 include email
        { withCredentials: true }
      );

      setResendMessage(res.data.message);
      setError("");
      setCountdown(30);
      toast.success("New verification code sent!");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to resend OTP");
      toast.error(err?.response?.data?.message || "Failed to resend OTP");
    } finally {
      setIsResending(false);
    }
  };

  const handleGoBack = () => {
    navigate(-1);
  };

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
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden relative z-10 border border-gray-200"
        >
          {/* Decorative header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white relative overflow-hidden">
            {/* Meteor effects */}
            <Meteors number={5} className="z-0" />

            <div className="relative z-10">
              <button
                onClick={handleGoBack}
                className="flex items-center gap-2 text-blue-100 hover:text-white transition-colors mb-6 group"
              >
                <motion.div
                  whileHover={{ x: -3 }}
                  transition={{ type: "spring", stiffness: 500 }}
                  className="flex items-center"
                >
                  <ArrowLeft
                    size={18}
                    className="group-hover:-translate-x-1 transition-transform"
                  />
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
                <h2 className="text-2xl font-bold">Verify Your Email</h2>
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="flex justify-center mb-6">
              <AnimatedGradientBorder borderRadius="100%" className="w-16 h-16">
                <div className="w-full h-full rounded-full bg-blue-50 flex items-center justify-center">
                  <Mail size={32} className="text-blue-600" />
                </div>
              </AnimatedGradientBorder>
            </div>

            <h2 className="text-2xl font-bold text-center mb-2 text-gray-800">
              Verify Your Email
            </h2>

            <p className="text-gray-600 text-center mb-6">
              We've sent a 6-digit verification code to <br />
              <strong className="text-gray-800">{sessionEmail}</strong>
            </p>

            <div className="mb-6">
              <label
                htmlFor="otp"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Verification Code
              </label>
              <AnimatedGradientBorder borderRadius="0.75rem">
                <input
                  id="otp"
                  type="text"
                  value={otp}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "");
                    setOtp(value.slice(0, 6));
                    setError("");
                  }}
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  className="w-full px-5 py-3 rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-center text-xl font-mono tracking-widest"
                />
              </AnimatedGradientBorder>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-red-600 text-sm mb-4 text-center p-3 bg-red-50 rounded-lg flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              onClick={handleVerify}
              disabled={isVerifying || !otp || otp.length !== 6}
              className={`w-full py-3.5 px-4 rounded-lg font-medium text-white shadow-lg transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden group ${
                isVerifying || !otp || otp.length !== 6
                  ? "bg-blue-300 cursor-not-allowed"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              }`}
              whileHover={{
                scale: isVerifying || !otp || otp.length !== 6 ? 1 : 1.01,
              }}
              whileTap={{
                scale: isVerifying || !otp || otp.length !== 6 ? 1 : 0.99,
              }}
              onHoverStart={() => setIsHoveringButton(true)}
              onHoverEnd={() => setIsHoveringButton(false)}
            >
              <span className="absolute inset-0 bg-gradient-to-r from-blue-700 to-indigo-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
              <span className="absolute inset-0 flex items-center justify-center">
                {isHoveringButton && !isVerifying && (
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
              {isVerifying ? (
                <>
                  <RotateCw className="w-5 h-5 animate-spin relative" />
                  <span className="relative">Verifying...</span>
                </>
              ) : (
                <>
                  <Fingerprint className="w-5 h-5 relative" />
                  <span className="relative">Verify & Continue</span>
                  <ArrowRight className="w-5 h-5 relative" />
                </>
              )}
            </motion.button>

            <div className="text-center mt-6">
              <p className="text-sm text-gray-500 mb-2">
                Didn't receive the code?
              </p>
              <button
                onClick={handleResendOtp}
                disabled={countdown > 0 || isResending}
                className={`text-sm font-medium flex items-center justify-center gap-1 mx-auto ${
                  countdown > 0 || isResending
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-blue-600 hover:text-blue-800"
                }`}
              >
                {isResending ? (
                  <>
                    <RotateCw size={14} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>Resend OTP {countdown > 0 && `(${countdown}s)`}</>
                )}
              </button>
            </div>

            <AnimatePresence>
              {resendMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-green-600 text-sm mt-4 text-center p-3 bg-green-50 rounded-lg flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  {resendMessage}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </AuroraBackground>
    </div>
  );
}
