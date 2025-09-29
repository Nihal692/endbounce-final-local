import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../services/authService";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Lock,
  ArrowRight,
  Sparkles,
  Shield,
  Eye,
  EyeOff,
  ChevronLeft,
  X,
  Fingerprint,
  Rocket,
  Satellite,
  Atom,
  Stars,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import Particles from "react-tsparticles";
import { loadFull } from "tsparticles";
import { useTheme } from "../context/ThemeContext";
import { AuroraBackground } from "../components/ui/aurora-background";
import { TextGenerateEffect } from "../components/ui/text-generate-effect";
import { AnimatedGradientBorder } from "../components/ui/animated-gradient-border";
import { Meteors } from "../components/ui/meteors";
import { TypewriterEffect } from "../components/ui/typewriter-effect";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";

const welcomeWords = [
  { text: "Welcome" },
  { text: "Back" },
  { text: "to" },
  { text: "EndBounce", className: "text-blue-600" },
];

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

export default function Login() {
  const { login } = useAuth();
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [isHoveringLogo, setIsHoveringLogo] = useState(false);
  const [isHoveringButton, setIsHoveringButton] = useState(false);
  const [particlesInitialized, setParticlesInitialized] = useState(false);

  const particlesInit = async (engine) => {
    await loadFull(engine);
    setParticlesInitialized(true);
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await axios.post(
        "/api/auth/google-login",
        { token: credentialResponse.credential },
        { withCredentials: true }
      );

      // 🔒 Handle email verification requirement
      if (res.data.requiresVerification) {
        toast.error(res.data.message || "Please verify your email first.", {
          duration: 3000,
          position: "top-center",
        });
        navigate("/verify-email", { state: { email: res.data.email } });
        return;
      }

      // 🔑 Handle 2FA
      if (res.data.requires2FA) {
        const method = res.data.method || "email";
        localStorage.setItem(
          "pending2FA",
          JSON.stringify({
            email: res.data.email,
            method,
            userId: res.data.userId,
          })
        );
        if (method === "totp") {
          navigate("/2fa-totp");
        } else {
          navigate("/2fa-login");
        }
        return;
      }

      // 📝 Handle incomplete profile
      if (res.data.requireProfileCompletion) {
        navigate("/complete-profile");
        return;
      }

      // ✅ Successful login
      const user = res.data.user;
      login(user);
      localStorage.setItem("user", JSON.stringify(user));

      toast.success("Google login successful!", {
        duration: 2000,
        position: "top-center",
        icon: <Rocket className="text-blue-500" />,
      });

      setTimeout(() => {
        if (user.role === "superadmin") {
          navigate("/superadmin");
        } else {
          navigate("/dashboard");
        }
      }, 1500);
    } catch (err) {
      console.error("Google login failed:", err);
      setError("Account Not Found Please Sign Up");
      toast.error("Google login failed", {
        position: "top-center",
        duration: 2000,
        icon: <X className="text-red-500" />,
      });
    }
  };

  const handleGoogleError = () => {
    setError("Google login was cancelled or failed.");
    toast.error("Google login was cancelled or failed.", {
      duration: 2000,
      position: "top-center",
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await loginUser(email, password);

      if (res.requiresVerification) {
        toast.error(
          res.message || "Please verify your email before logging in.",
          {
            duration: 3000,
            position: "top-center",
          }
        );

        // pass the email to verify page
        navigate("/verify-email", { state: { email: res.email } });
        return;
      }

      if (res.requires2FA) {
        const method = res.method || res.two_fa_method || "email"; // fallback safety

        localStorage.setItem(
          "pending2FA",
          JSON.stringify({
            email: res.email,
            method,
            userId: res.userId,
          })
        );

        if (method === "totp") {
          navigate("/2fa-totp"); // this should be the TOTP login page
        } else {
          navigate("/2fa-login"); // default to email OTP page
        }
        return;
      }

      const user = res?.user;

      if (!user) {
        throw new Error("Unexpected error: User info not returned");
      }

      login(user);

      localStorage.setItem(
        "user",
        JSON.stringify({
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          credits: user.credits ?? 0,
        })
      );

      toast.success("Login successful!", {
        position: "top-center",
        duration: 2000,
        icon: <Rocket className="text-blue-500" />,
      });

      setTimeout(() => {
        if (user.role === "superadmin") {
          navigate("/superadmin");
        } else {
          navigate("/dashboard");
        }
      }, 1500);
    } catch (err) {
      console.error("Login failed:", err);

      const status = err?.response?.status;
      const data = err?.response?.data;

      // 🔒 Handle unverified email (403 from backend)
      if (status === 403 && data?.requiresVerification) {
        toast.error(
          data.message || "Please verify your email before logging in.",
          {
            duration: 3000,
            position: "top-center",
          }
        );

        navigate("/verify-email", { state: { email: data.email } });
        return;
      }

      // ❌ Default error handler
      setError(data?.message || "Invalid credentials");
      toast.error("Login failed", {
        position: "top-center",
        duration: 2000,
        description: data?.message || "Please check your credentials",
        icon: <X className="text-red-500" />,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Advanced Particle Background */}
      {particlesInitialized && (
        <Particles
          id="tsparticles"
          init={particlesInit}
          options={{
            fullScreen: { enable: false, zIndex: 0 },
            particles: {
              number: {
                value: 80,
                density: {
                  enable: true,
                  value_area: 800,
                },
              },
              color: {
                value: theme === "dark" ? "#3b82f6" : "#2563eb",
              },
              shape: {
                type: "circle",
                stroke: {
                  width: 0,
                  color: "#000000",
                },
                polygon: {
                  nb_sides: 5,
                },
              },
              opacity: {
                value: 0.5,
                random: true,
                anim: {
                  enable: true,
                  speed: 1,
                  opacity_min: 0.1,
                  sync: false,
                },
              },
              size: {
                value: 3,
                random: true,
                anim: {
                  enable: true,
                  speed: 2,
                  size_min: 0.3,
                  sync: false,
                },
              },
              line_linked: {
                enable: true,
                distance: 150,
                color: theme === "dark" ? "#3b82f6" : "#2563eb",
                opacity: 0.4,
                width: 1,
              },
              move: {
                enable: true,
                speed: 1,
                direction: "none",
                random: true,
                straight: false,
                out_mode: "out",
                bounce: false,
                attract: {
                  enable: true,
                  rotateX: 600,
                  rotateY: 1200,
                },
              },
            },
            interactivity: {
              detect_on: "canvas",
              events: {
                onhover: {
                  enable: true,
                  mode: "grab",
                },
                onclick: {
                  enable: true,
                  mode: "push",
                },
                resize: true,
              },
              modes: {
                grab: {
                  distance: 140,
                  line_linked: {
                    opacity: 1,
                  },
                },
                bubble: {
                  distance: 400,
                  size: 40,
                  duration: 2,
                  opacity: 8,
                  speed: 3,
                },
                repulse: {
                  distance: 200,
                  duration: 0.4,
                },
                push: {
                  particles_nb: 4,
                },
                remove: {
                  particles_nb: 2,
                },
              },
            },
            retina_detect: true,
          }}
        />
      )}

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
          className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] relative z-10 border border-gray-200"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          {/* Left decorative panel */}
          <div className="hidden md:block w-1/3 bg-gradient-to-b from-blue-500 to-indigo-900 p-8 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute rounded-full bg-white"
                  style={{
                    width: Math.random() * 10 + 5,
                    height: Math.random() * 10 + 5,
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                  }}
                  animate={{
                    y: [0, Math.random() * 40 - 20],
                    opacity: [0.3, 0.7, 0.3],
                  }}
                  transition={{
                    duration: Math.random() * 10 + 10,
                    repeat: Infinity,
                    repeatType: "reverse",
                  }}
                />
              ))}
            </div>

            {/* Meteor effects */}
            <Meteors number={10} className="z-0" />

            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex justify-center items-center mb-8 relative z-10"
              onHoverStart={() => setIsHoveringLogo(true)}
              onHoverEnd={() => setIsHoveringLogo(false)}
            >
              <AnimatedGradientBorder borderRadius="1.5rem">
                <motion.img
                  src="/bounce.jpg"
                  alt="EndBounce Logo"
                  className="w-64 h-auto object-contain rounded-2xl"
                  animate={{
                    rotate: isHoveringLogo ? [0, 5, -5, 0] : 0,
                    scale: isHoveringLogo ? [1, 1.12, 1.12, 1] : 1,
                  }}
                  transition={{
                    duration: 1,
                    repeat: isHoveringLogo ? Infinity : 0,
                    repeatDelay: 3,
                  }}
                />
              </AnimatedGradientBorder>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-16 text-white relative z-10"
            >
              <h2 className="text-3xl font-bold mb-4">
                <TextGenerateEffect words="Welcome back!" />
              </h2>
              <p className="text-blue-100 leading-relaxed">
                Access your EndBounce dashboard to manage all your email
                communications and campaigns in one powerful platform.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="absolute bottom-8 left-8 right-8 z-10"
            >
              <div className="flex items-center gap-3">
                <AnimatedGradientBorder
                  borderRadius="100%"
                  className="w-10 h-10"
                >
                  <div className="w-full h-full rounded-full bg-white/10 flex items-center justify-center">
                    <Shield className="text-white" size={16} />
                  </div>
                </AnimatedGradientBorder>
                <div>
                  <p className="text-white font-medium">
                    Secure authentication
                  </p>
                  <p className="text-blue-100 text-sm">256-bit encryption</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right form panel */}
          <div className="w-full md:w-2/3 p-8 md:p-12 flex flex-col relative">
            {/* Floating atoms animation */}
            <motion.div
              className="absolute top-0 right-0 opacity-10"
              animate={{
                rotate: 360,
              }}
              transition={{
                duration: 60,
                repeat: Infinity,
                ease: "linear",
              }}
            >
              <Atom size={120} className="text-blue-500" />
            </motion.div>

            <div className="flex justify-between items-center mb-8">
              <Link
                to="/signup"
                className="flex items-center text-blue-600  hover:text-blue-800  transition-colors group"
              >
                <motion.div
                  whileHover={{ x: -3 }}
                  transition={{ type: "spring", stiffness: 500 }}
                  className="flex items-center"
                >
                  <ChevronLeft
                    size={18}
                    className="mr-1 group-hover:-translate-x-1 transition-transform"
                  />
                  Back to Signup
                </motion.div>
              </Link>

              <div className="md:hidden flex items-center">
                <AnimatedGradientBorder
                  borderRadius="0.5rem"
                  className="w-8 h-8"
                >
                  <div className="w-full h-full rounded-lg flex items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600">
                    <Sparkles className="text-white" size={16} />
                  </div>
                </AnimatedGradientBorder>
                <h1 className="ml-2 font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  EndBounce
                </h1>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex-grow flex flex-col"
            >
              <div className="mb-8">
                <TypewriterEffect
                  words={welcomeWords}
                  className="mb-2 text-gray-800"
                />
                <p className="text-gray-800">
                  Sign in to access your EndBounce dashboard
                </p>
              </div>

              <form
                onSubmit={handleLogin}
                className="space-y-5 flex-grow flex flex-col"
              >
                <div className="space-y-5">
                  {/* Email */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Email Address
                    </label>
                    <AnimatedGradientBorder borderRadius="0.75rem">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <Mail className="w-5 h-5" />
                        </div>
                        <input
                          id="email"
                          type="email"
                          placeholder="your@email.com"
                          className="w-full pl-10 pr-4 py-3 bg-transparent rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-gray-300 "
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          autoComplete="email"
                        />
                      </div>
                    </AnimatedGradientBorder>
                  </motion.div>

                  {/* Password */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <div className="flex justify-between items-center">
                      <label
                        htmlFor="password"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Password
                      </label>
                      <Link
                        to="/forgot-password"
                        className="text-xs font-medium text-blue-600 hover:text-blue-800  hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <AnimatedGradientBorder borderRadius="0.75rem">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 ">
                          <Lock className="w-5 h-5" />
                        </div>
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-12 py-3 bg-transparent rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-gray-300 "
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 "
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </AnimatedGradientBorder>
                  </motion.div>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-3 bg-red-50 rounded-lg border border-red-200 text-red-600 text-sm flex items-start gap-2"
                    >
                      <X className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-auto pt-4">
                  <motion.button
                    type="submit"
                    className="w-full bg-gradient-to-r from-blue-500 to-indigo-900 text-white py-3.5 px-4 rounded-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden group"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    disabled={isLoading}
                    onHoverStart={() => setIsHoveringButton(true)}
                    onHoverEnd={() => setIsHoveringButton(false)}
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-blue-300 to-indigo-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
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
                        <span className="relative">Signing In...</span>
                      </>
                    ) : (
                      <>
                        <Fingerprint className="w-5 h-5 relative" />
                        <span className="relative">Sign In</span>
                        <ArrowRight className="w-5 h-5 relative" />
                      </>
                    )}
                  </motion.button>

                  {/* Divider */}
                  <div className="flex items-center gap-4 my-6">
                    <hr className="flex-grow border-gray-300 " />
                    <span className="text-gray-500 text-sm">OR</span>
                    <hr className="flex-grow border-gray-300 " />
                  </div>

                  <div className="w-full flex justify-center mt-4">
                    <div className="w-full max-w-sm flex justify-center">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                        theme="outline"
                        size="large"
                        width="100%"
                      />
                    </div>
                  </div>

                  <div className="mt-6 text-center">
                    <p className="text-gray-500 ">
                      Don't have an account?{" "}
                      <Link
                        to="/signup"
                        className="text-blue-600  hover:text-blue-800 font-medium transition-colors"
                      >
                        Create account
                      </Link>
                    </p>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        </motion.div>
      </AuroraBackground>
    </div>
  );
}
