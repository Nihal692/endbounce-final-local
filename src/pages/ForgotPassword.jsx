import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  ArrowLeft,
  Shield,
  ArrowRight,
  Fingerprint,
  X,
  Stars,
} from "lucide-react";
import API from "../utils/api";
import { toast } from "sonner";
import { AuroraBackground } from "../components/ui/aurora-background";
import { AnimatedGradientBorder } from "../components/ui/animated-gradient-border";
import { Meteors } from "../components/ui/meteors";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email) {
      toast.warning("Please enter your email address");
      return;
    }

    try {
      setIsLoading(true);
      await API.post("/auth/forgot-password/send-otp", { email });
      localStorage.setItem("forgot_email", email);
      toast.success("OTP sent successfully to your email");
      navigate("/verify-forgot-otp");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to send OTP. Please try again."
      );
      toast.error(
        err.response?.data?.message || "Failed to send OTP. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuroraBackground className="flex items-center justify-center p-4">
      {/* Animated floating shapes */}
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

      {/* Main card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden relative z-10 border border-gray-200"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-900 p-8 text-white relative overflow-hidden">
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
                <ArrowLeft
                  size={18}
                  className="group-hover:-translate-x-1 transition-transform"
                />
                Back
              </motion.div>
            </button>

            <div className="flex items-center gap-4">
              <AnimatedGradientBorder borderRadius="100%" className="w-12 h-12">
                <div className="w-full h-full rounded-full bg-white/10 flex items-center justify-center">
                  <Shield size={24} className="text-white" />
                </div>
              </AnimatedGradientBorder>
              <h2 className="text-2xl font-bold">Reset Your Password</h2>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8">
          <div className="mb-6">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Email Address
            </label>
            <AnimatedGradientBorder borderRadius="0.75rem">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail size={18} />
                </div>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  autoFocus
                />
              </div>
            </AnimatedGradientBorder>
            <p className="mt-2 text-sm text-gray-500">
              We'll send a verification code to this email
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="p-3 bg-red-50 rounded-lg border border-red-200 text-red-600 text-sm flex items-start gap-2 mb-4"
              >
                <X className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            disabled={isLoading || !email}
            className={`w-full py-3.5 px-4 rounded-lg font-medium text-white shadow-lg transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden group ${
              isLoading || !email
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-500 to-indigo-900 hover:from-blue-900 hover:to-indigo-500"
            }`}
            onHoverStart={() => setIsHoveringButton(true)}
            onHoverEnd={() => setIsHoveringButton(false)}
          >
            <span className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-900 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
            <span className="absolute inset-0 flex items-center justify-center">
              {isHoveringButton && (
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
            {isLoading ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span className="relative">Sending...</span>
              </>
            ) : (
              <>
                <Fingerprint className="w-5 h-5 relative" />
                <span className="relative">Send Verification Code</span>
                <ArrowRight className="w-5 h-5 relative" />
              </>
            )}
          </motion.button>
        </form>

        <div className="px-8 pb-8 text-center">
          <p className="text-sm text-gray-600">
            Remember your password?{" "}
            <button
              onClick={() => navigate("/login")}
              className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              Sign in instead
            </button>
          </p>
        </div>
      </motion.div>
    </AuroraBackground>
  );
}
