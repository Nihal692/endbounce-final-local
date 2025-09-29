import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { signupUser } from "../services/authService";
import {
  Mail,
  Lock,
  User,
  Briefcase,
  Phone,
  Sparkles,
  ChevronLeft,
  Check,
  X,
  Eye,
  EyeOff,
  Fingerprint,
  ArrowRight,
  Shield,
  Atom,
  Stars,
} from "lucide-react";
import PhoneInput from "react-phone-input-2";
import { toast } from "sonner";
import axios from "axios";
import { AuroraBackground } from "../components/ui/aurora-background";
import { TextGenerateEffect } from "../components/ui/text-generate-effect";
import { AnimatedGradientBorder } from "../components/ui/animated-gradient-border";
import { Meteors } from "../components/ui/meteors";
import { TypewriterEffect } from "../components/ui/typewriter-effect";
import { GoogleLogin } from "@react-oauth/google";

const welcomeWords = [
  { text: "Create" },
  { text: "Your" },
  { text: "Account", className: "text-blue-600" },
];

const Signup = () => {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    title: "",
    company: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isHoveringButton, setIsHoveringButton] = useState(false);
  const blockedDomains = [
    "gmail.com",
    "yahoo.com",
    "hotmail.com",
    "outlook.com",
    "aol.com",
    "icloud.com",
    "live.com",
    "msn.com",
    "protonmail.com",
    "zoho.com",
    "gmx.com",
    "mail.com",
    "yandex.com",
    "pm.me",
  ];

  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setFieldErrors({}); // reset old errors

    let newErrors = {};

    if (!form.first_name.trim())
      newErrors.first_name = "First name is required";
    if (!form.last_name.trim()) newErrors.last_name = "Last name is required";
    if (!form.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      newErrors.email = "Enter a valid email address";

    if (!form.password.trim()) newErrors.password = "Password is required";
    if (!form.title.trim()) newErrors.title = "Job title is required";
    if (!form.company.trim()) newErrors.company = "Company name is required";
    if (!form.phone.trim()) newErrors.phone = "Phone number is required";

    // Block free email providers
    const emailDomain = form.email.split("@")[1]?.toLowerCase();
    if (emailDomain && blockedDomains.includes(emailDomain)) {
      newErrors.email =
        "Please use your official company email (Gmail/Yahoo/Outlook not allowed)";
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await signupUser({ ...form });
      localStorage.setItem("temp_signup_email", form.email);
      navigate("/verify-email");
    } catch (err) {
      setError(
        err?.response?.data?.message || "Signup failed. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  // Password strength indicators
  const passwordStrength = {
    hasMinLength: form.password.length >= 8,
    hasUpperCase: /[A-Z]/.test(form.password),
    hasNumber: /\d/.test(form.password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(form.password),
  };
  const strengthScore = Object.values(passwordStrength).filter(Boolean).length;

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

  const fieldConfig = {
    first_name: { icon: <User className="w-5 h-5" />, type: "text" },
    last_name: { icon: <User className="w-5 h-5" />, type: "text" },
    email: { icon: <Mail className="w-5 h-5" />, type: "email" },
    password: {
      icon: <Lock className="w-5 h-5" />,
      type: showPassword ? "text" : "password",
    },
    title: { icon: <Briefcase className="w-5 h-5" />, type: "text" },
    company: { icon: <Briefcase className="w-5 h-5" />, type: "text" },
    phone: { icon: <Phone className="w-5 h-5" />, type: "tel" },
  };

  return (
    <AuroraBackground className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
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
          >
            <AnimatedGradientBorder borderRadius="1.5rem">
              <motion.img
                src="/bounce.jpg"
                alt="EndBounce Logo"
                className="w-64 h-auto object-contain rounded-2xl"
              />
            </AnimatedGradientBorder>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 text-white relative z-10"
          >
            <h2 className="text-3xl font-bold mb-4 ">
              <TextGenerateEffect words="Welcome to EndBounce" />
            </h2>
            <p className="text-blue-100 leading-relaxed">
              Join thousands of professionals who trust EndBounce for their
              business communication needs. Get started with your admin account
              today.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="absolute bottom-8 left-8 right-8 z-10"
          >
            <div className="flex items-center gap-3">
              <AnimatedGradientBorder borderRadius="100%" className="w-10 h-10">
                <div className="w-full h-full rounded-full bg-white/10 flex items-center justify-center">
                  <Shield className="text-white" size={16} />
                </div>
              </AnimatedGradientBorder>
              <div>
                <p className="text-white font-medium">
                  Enterprise-grade security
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
              to="/login"
              className="flex items-center text-blue-600 hover:text-blue-800 transition-colors group"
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
                Back to Login
              </motion.div>
            </Link>

            <div className="md:hidden flex items-center">
              <AnimatedGradientBorder borderRadius="0.5rem" className="w-8 h-8">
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
                className="mb-2 text-blue-800"
              />
              <p className="text-gray-500">
                Join EndBounce's powerful email platform
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5 flex flex-col flex-1 overflow-y-auto"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  "first_name",
                  "last_name",
                  "email",
                  "password",
                  "title",
                  "company",
                  "phone",
                ].map((field, idx) => (
                  <motion.div
                    key={field}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + idx * 0.05 }}
                    className={
                      field === "password" || field === "email"
                        ? "md:col-span-2"
                        : ""
                    }
                  >
                    <label
                      htmlFor={field}
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      {field
                        .replace("_", " ")
                        .replace(/^\w/, (c) => c.toUpperCase())}
                    </label>
                    <AnimatedGradientBorder borderRadius="0.75rem">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          {fieldConfig[field].icon}
                        </div>

                        {field === "phone" ? (
                          <PhoneInput
                            country={"in"}
                            value={form.phone}
                            onChange={(value) =>
                              setForm({ ...form, phone: value })
                            }
                            inputProps={{
                              name: "phone",
                              // required: true,
                              onInvalid: (e) =>
                                e.target.setCustomValidity(
                                  "Phone number is required"
                                ),
                              onInput: (e) => e.target.setCustomValidity(""),
                              className:
                                "w-full bg-transparent rounded-lg py-3 pl-12 pr-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent",
                            }}
                            containerClass="w-full"
                            inputClass="!w-full !pl-12 !pr-4 !py-3 !text-base"
                            buttonClass="!border-0 !bg-transparent"
                            dropdownClass="!z-[1000]"
                          />
                        ) : (
                          <input
                            id={field}
                            name={field}
                            type={fieldConfig[field].type}
                            placeholder={`Enter your ${field.replace(
                              "_",
                              " "
                            )}`}
                            className="w-full bg-transparent rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={form[field]}
                            onChange={handleChange}
                            // required
                            onFocus={() =>
                              field === "password" && setPasswordFocused(true)
                            }
                            onBlur={() =>
                              field === "password" && setPasswordFocused(false)
                            }
                            onInvalid={(e) => {
                              if (field === "first_name")
                                e.target.setCustomValidity(
                                  "First name is required"
                                );
                              else if (field === "last_name")
                                e.target.setCustomValidity(
                                  "Last name is required"
                                );
                              else if (field === "email")
                                e.target.setCustomValidity(
                                  "A valid company email is required"
                                );
                              else if (field === "password")
                                e.target.setCustomValidity(
                                  "Password is required"
                                );
                              else if (field === "title")
                                e.target.setCustomValidity(
                                  "Job title is required"
                                );
                              else if (field === "company")
                                e.target.setCustomValidity(
                                  "Company name is required"
                                );
                              else if (field === "phone")
                                e.target.setCustomValidity(
                                  "Phone number is required"
                                );
                            }}
                            onInput={(e) => e.target.setCustomValidity("")}
                          />
                        )}
                        {field === "password" && (
                          <button
                            type="button"
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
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
                        )}
                      </div>
                    </AnimatedGradientBorder>

                    {/* ✅ Correct dynamic error message */}
                    {fieldErrors[field] && (
                      <p className="mt-1 text-sm text-red-600">
                        {fieldErrors[field]}
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Password strength meter */}
              {(passwordFocused || form.password) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">
                      Password strength
                    </span>
                    <span className="text-xs font-medium">
                      {strengthScore < 2
                        ? "Weak"
                        : strengthScore < 4
                        ? "Good"
                        : "Strong"}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        strengthScore < 2
                          ? "bg-red-500"
                          : strengthScore < 4
                          ? "bg-yellow-500"
                          : "bg-green-500"
                      }`}
                      style={{ width: `${(strengthScore / 4) * 100}%` }}
                    ></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                    {Object.entries(passwordStrength).map(([key, met]) => (
                      <div key={key} className="flex items-center gap-1">
                        {met ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <X className="w-3 h-3 text-red-500" />
                        )}
                        <span>
                          {key
                            .replace("has", "")
                            .replace(/([A-Z])/g, " $1")
                            .trim()}
                          {key === "hasMinLength" && " (8+ chars)"}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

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

              <div className="mt-auto pt-4 pb-6 space-y-6">
                {/* Manual signup button */}
                <motion.button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-500 to-indigo-900 text-white py-3.5 px-4 rounded-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden group"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  disabled={isSubmitting}
                  onHoverStart={() => setIsHoveringButton(true)}
                  onHoverEnd={() => setIsHoveringButton(false)}
                >
                  {isSubmitting ? (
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
                      <span className="relative">Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <Fingerprint className="w-5 h-5 relative" />
                      <span className="relative">Create Admin Account</span>
                      <ArrowRight className="w-5 h-5 relative" />
                    </>
                  )}
                </motion.button>

                {/* Divider */}
                <div className="flex items-center gap-4">
                  <hr className="flex-grow border-gray-300" />
                  <span className="text-gray-500 text-sm">OR</span>
                  <hr className="flex-grow border-gray-300" />
                </div>

                {/* Google Signup */}
                <div className="w-full flex justify-center mt-4">
                  <div className="w-full max-w-sm flex justify-center">
                    <GoogleLogin
                      onSuccess={async (credentialResponse) => {
                        try {
                          const res = await axios.post(
                            "/api/auth/google-signup",
                            { token: credentialResponse.credential },
                            { withCredentials: true }
                          );

                          toast.success("Google signup successful!", {
                            position: "top-center",
                            duration: 2000,
                          });

                          if (res.data.requireProfileCompletion) {
                            navigate("/complete-profile");
                          } else {
                            navigate("/dashboard");
                          }
                        } catch (err) {
                          const message =
                            err?.response?.data?.message ||
                            "Google signup failed. Try again.";

                          setError(message);
                          toast.error(message, { position: "top-center" });
                        }
                      }}
                      onError={() => {
                        const message =
                          "Google signup was cancelled or failed.";
                        setError(message);
                        toast.error(message, { position: "top-center" });
                      }}
                      theme="outline"
                      size="large"
                      width="100%"
                    />
                  </div>
                </div>

                {/* Already have account */}
                <div className="text-center">
                  <p className="text-gray-500">
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                    >
                      Sign in here
                    </Link>
                  </p>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      </motion.div>
    </AuroraBackground>
  );
};

export default Signup;
