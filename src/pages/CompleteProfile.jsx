import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Briefcase,
  Phone,
  Lock,
  Check,
  X,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { AnimatedGradientBorder } from "../components/ui/animated-gradient-border";

const CompleteProfile = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    title: "",
    company: "",
    phone: "",
    password: "",
    confirm_password: "",
  });

  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [progress, setProgress] = useState(0);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // ✅ Track form completion progress
  useEffect(() => {
    const totalFields = Object.keys(form).length;
    const filledFields = Object.values(form).filter(
      (value) => value.trim() !== ""
    ).length;
    setProgress(Math.round((filledFields / totalFields) * 100));
  }, [form]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });

    if (fieldErrors[name]) {
      setFieldErrors({ ...fieldErrors, [name]: "" });
    }
  };

  // ✅ Password strength checks
  const passwordStrength = {
    hasMinLength: form.password.length >= 8,
    hasUpperCase: /[A-Z]/.test(form.password),
    hasNumber: /\d/.test(form.password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(form.password),
  };
  const strengthScore = Object.values(passwordStrength).filter(Boolean).length;

  const validateForm = () => {
    let newErrors = {};

    if (!form.first_name.trim())
      newErrors.first_name = "First name is required";
    if (!form.last_name.trim()) newErrors.last_name = "Last name is required";
    if (!form.title.trim()) newErrors.title = "Job title is required";
    if (!form.company.trim()) newErrors.company = "Company is required";

    if (!form.phone.trim()) newErrors.phone = "Phone number is required";

    if (!form.password.trim()) {
      newErrors.password = "Password is required";
    } else if (strengthScore < 3) {
      newErrors.password = "Password is too weak";
    }

    if (!form.confirm_password.trim()) {
      newErrors.confirm_password = "Confirm your password";
    } else if (form.password !== form.confirm_password) {
      newErrors.confirm_password = "Passwords do not match";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      setLoading(false);
      document.getElementById(Object.keys(newErrors)[0])?.focus();
      return;
    }

    try {
      await axios.post(
        "/api/auth/complete-profile",
        { ...form },
        { withCredentials: true }
      );

      toast.success("Profile completed successfully!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to complete profile. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden relative"
      >
        {/* Progress bar */}
        <div className="h-1.5 w-full bg-gray-100">
          <motion.div
            className="h-full bg-gradient-to-r from-blue-500 to-indigo-600"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>

        <div className="p-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
              Complete Your Profile
            </h2>
            <p className="text-gray-600">
              Please provide the required details to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* First & Last name */}
            <div className="grid grid-cols-2 gap-4">
              {["first_name", "last_name"].map((name) => (
                <div key={name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {name === "first_name" ? "First Name" : "Last Name"}
                  </label>
                  <AnimatedGradientBorder borderRadius="0.75rem">
                    <div className="relative">
                      <User
                        className="absolute inset-y-0 left-0 ml-3 my-auto text-gray-400"
                        size={18}
                      />
                      <input
                        id={name}
                        name={name}
                        type="text"
                        value={form[name]}
                        onChange={handleChange}
                        placeholder={`Enter ${name.replace("_", " ")}`}
                        className="w-full bg-transparent rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </AnimatedGradientBorder>
                  {fieldErrors[name] && (
                    <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle size={14} /> {fieldErrors[name]}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Job title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job Title
              </label>
              <AnimatedGradientBorder borderRadius="0.75rem">
                <div className="relative">
                  <Briefcase
                    className="absolute inset-y-0 left-0 ml-3 my-auto text-gray-400"
                    size={18}
                  />
                  <input
                    id="title"
                    name="title"
                    type="text"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Enter Job Title"
                    className="w-full bg-transparent rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </AnimatedGradientBorder>
              {fieldErrors.title && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {fieldErrors.title}
                </p>
              )}
            </div>

            {/* Company */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company
              </label>
              <AnimatedGradientBorder borderRadius="0.75rem">
                <div className="relative">
                  <Briefcase
                    className="absolute inset-y-0 left-0 ml-3 my-auto text-gray-400"
                    size={18}
                  />
                  <input
                    id="company"
                    name="company"
                    type="text"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Enter Company"
                    className="w-full bg-transparent rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </AnimatedGradientBorder>
              {fieldErrors.company && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {fieldErrors.company}
                </p>
              )}
            </div>

            {/* Phone with country selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <PhoneInput
                country={"us"}
                value={form.phone}
                onChange={(value) => setForm({ ...form, phone: value })}
                inputClass="!w-full !pl-12 !pr-4 !py-3 !text-base"
                buttonClass="!border-0 !bg-transparent"
                containerClass="w-full"
                dropdownClass="!z-[1000]"
              />
              {fieldErrors.phone && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <AnimatedGradientBorder borderRadius="0.75rem">
                <div className="relative">
                  <Lock
                    className="absolute inset-y-0 left-0 ml-3 my-auto text-gray-400"
                    size={18}
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={handleChange}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    placeholder="Enter Password"
                    className="w-full bg-transparent rounded-lg py-3 pl-10 pr-10 focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </AnimatedGradientBorder>
              {fieldErrors.password && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Password strength meter */}
            {(passwordFocused || form.password) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Password strength</span>
                  <span>
                    {strengthScore < 2
                      ? "Weak"
                      : strengthScore < 4
                      ? "Good"
                      : "Strong"}
                  </span>
                </div>
                <div className="w-full bg-gray-200 h-2 rounded-full">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      strengthScore < 2
                        ? "bg-red-500"
                        : strengthScore < 4
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                    style={{ width: `${(strengthScore / 4) * 100}%` }}
                  />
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
              </div>
            )}

            {/* Confirm password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <AnimatedGradientBorder borderRadius="0.75rem">
                <div className="relative">
                  <Lock
                    className="absolute inset-y-0 left-0 ml-3 my-auto text-gray-400"
                    size={18}
                  />
                  <input
                    id="confirm_password"
                    name="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={form.confirm_password}
                    onChange={handleChange}
                    placeholder="Confirm Password"
                    className="w-full bg-transparent rounded-lg py-3 pl-10 pr-10 focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </AnimatedGradientBorder>
              {fieldErrors.confirm_password && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {fieldErrors.confirm_password}
                </p>
              )}
            </div>

            {/* Submit button */}
            <motion.button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white py-3.5 px-4 rounded-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center relative overflow-hidden group"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              {loading ? "Saving..." : "Save & Continue"}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default CompleteProfile;
