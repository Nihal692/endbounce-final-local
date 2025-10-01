import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiHelpCircle,
  FiPaperclip,
  FiSend,
  FiCheckCircle,
  FiAlertCircle,
  FiX,
} from "react-icons/fi";
import anime from "animejs";

const HelpDesk = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({ subject: "", message: "", file: null });
  const [status, setStatus] = useState({ message: "", type: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const containerRef = useRef(null);
  const particlesRef = useRef(null);

  // Dark particle animation for background
  useEffect(() => {
    if (!particlesRef.current) return;

    const createParticle = () => {
      const particle = document.createElement("div");
      particle.style.position = "absolute";
      particle.style.width = `${Math.random() * 5 + 2}px`;
      particle.style.height = particle.style.width;
      particle.style.background = "rgba(0, 0, 0, 0.1)";
      particle.style.borderRadius = "50%";
      particle.style.top = `${Math.random() * 100}%`;
      particle.style.left = `${Math.random() * 100}%`;
      particlesRef.current.appendChild(particle);

      anime({
        targets: particle,
        translateX: `${(Math.random() - 0.5) * 100}px`,
        translateY: `${(Math.random() - 0.5) * 100}px`,
        opacity: [0, 0.6, 0],
        duration: Math.random() * 3000 + 2000,
        easing: "easeOutQuad",
        complete: () => {
          particle.remove();
          createParticle();
        },
      });
    };

    // Create initial particles
    for (let i = 0; i < 15; i++) {
      createParticle();
    }
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setForm({ ...form, [name]: files ? files[0] : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ message: "", type: "" });

    // Validate
    const newErrors = {};
    if (!form.subject.trim()) newErrors.subject = "Subject is required.";
    else if (form.subject.length > 100)
      newErrors.subject = "Subject cannot exceed 100 characters.";

    if (!form.message.trim()) newErrors.message = "Message is required.";
    else if (form.message.length > 500)
      newErrors.message = "Message cannot exceed 500 characters.";
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      animateError();
      return;
    }

    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("name", `${user.firstName} ${user.lastName}`);
    formData.append("email", user.email);
    formData.append("subject", form.subject);
    formData.append("message", form.message);
    if (form.file) formData.append("file", form.file);

    try {
      await axios.post(
        "https://bouncelessemail.com/api/helpdesk/request",
        formData,
        {
          withCredentials: true,
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // Animate form submission
      anime({
        targets: ".help-form",
        opacity: 0,
        translateY: 50,
        duration: 800,
        easing: "easeInOutQuad",
        complete: () => {
          setSubmitted(true);
          animateSuccess();
        },
      });

      setForm({ subject: "", message: "", file: null });
    } catch (err) {
      console.error(err);
      setStatus({
        message: "Failed to submit ticket. Please try again.",
        type: "error",
      });
      animateError();
    } finally {
      setIsSubmitting(false);
    }
  };

  const animateSuccess = () => {
    anime({
      targets: ".success-container",
      scale: [0.8, 1.05, 1],
      opacity: [0, 1],
      duration: 1000,
      easing: "easeOutElastic(1, .8)",
    });

    // Animate confetti
    anime({
      targets: ".confetti",
      translateY: function () {
        return anime.random(-200, -100);
      },
      translateX: function () {
        return anime.random(-100, 100);
      },
      rotate: function () {
        return anime.random(-180, 180);
      },
      opacity: [0, 1, 0],
      duration: function () {
        return anime.random(1000, 2000);
      },
      delay: function () {
        return anime.random(0, 400);
      },
      easing: "easeOutCirc",
    });
  };

  const animateError = () => {
    anime({
      targets: ".error-message, .error-field",
      translateX: [0, 10, -10, 0],
      duration: 400,
      easing: "easeInOutSine",
    });
  };

  const resetForm = () => {
    setSubmitted(false);
    setForm({ subject: "", message: "", file: null });
    setErrors({});

    anime({
      targets: ".help-form",
      opacity: [0, 1],
      translateY: [50, 0],
      duration: 800,
      easing: "easeOutQuad",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden relative">
      {/* Animated dark particles */}
      <div
        ref={particlesRef}
        className="absolute inset-0 overflow-hidden pointer-events-none"
      ></div>

      {/* Subtle gradient accents */}
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-100 rounded-full filter blur-3xl opacity-50"></div>
      <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-indigo-100 rounded-full filter blur-3xl opacity-50"></div>

      <div
        ref={containerRef}
        className="max-w-6xl mx-auto p-4 md:p-6 relative z-10"
      >
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="flex items-center gap-3 mb-8"
        >
          <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
            <FiHelpCircle className="text-white text-2xl" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-800">Help Desk</h2>
            <p className="text-gray-600">
              Get support for any issues or questions
            </p>
          </div>
        </motion.div>

        {/* Status Message */}
        {status.message && (
          <motion.div
            className={`${
              status.type === "success"
                ? "bg-green-100 text-green-800 border-green-200"
                : "bg-red-100 text-red-800 border-red-200"
            } flex items-center gap-2 p-4 rounded-xl border mb-6`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {status.type === "success" ? (
              <FiCheckCircle className="text-green-600" />
            ) : (
              <FiAlertCircle className="text-red-600" />
            )}
            <span>{status.message}</span>
          </motion.div>
        )}

        <div className="max-w-2xl mx-auto">
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.5 }}
                className="success-container relative bg-white rounded-2xl shadow-xl p-10 text-center border border-gray-200"
              >
                {/* Confetti animation */}
                {[...Array(30)].map((_, i) => (
                  <div
                    key={i}
                    className="confetti absolute w-2 h-2 opacity-0"
                    style={{
                      background: [
                        "#6366F1",
                        "#3B82F6",
                        "#10B981",
                        "#F59E0B",
                        "#EF4444",
                      ][i % 5],
                      top: "50%",
                      left: "50%",
                      borderRadius: i % 2 ? "50%" : "0",
                    }}
                  ></div>
                ))}

                <div className="relative z-10">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full mb-6 shadow-lg">
                    <FiCheckCircle className="text-white text-4xl" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    Thank You!
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Your support request has been submitted successfully. Our
                    team will respond to you via email within 24 hours.
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={resetForm}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors duration-300 shadow-md"
                  >
                    Submit Another Request
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5 }}
                className="help-form bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200"
              >
                <div className="p-6 bg-gradient-to-r from-blue-500 to-indigo-600 text-white relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/20 rounded-full"></div>
                  <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full"></div>
                  <div className="relative z-10">
                    <h3 className="text-xl font-semibold">
                      Submit a Support Request
                    </h3>
                    <p className="text-blue-100">
                      We'll get back to you via email
                    </p>
                  </div>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      placeholder="What's this about?"
                      value={form.subject}
                      onChange={handleChange}
                      maxLength={100}
                      className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-800 placeholder-gray-500 error-field ${
                        errors.subject ? "border-red-500" : "border-gray-200"
                      }`}
                    />
                    <div className="flex justify-between mt-2">
                      {errors.subject && (
                        <p className="text-red-600 text-sm">{errors.subject}</p>
                      )}
                      <p className="text-gray-500 text-xs">
                        {form.subject.length}/100
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message
                    </label>
                    <textarea
                      name="message"
                      placeholder="Describe your issue in detail..."
                      rows="5"
                      value={form.message}
                      onChange={handleChange}
                      maxLength={500}
                      className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-800 placeholder-gray-500 error-field ${
                        errors.message ? "border-red-500" : "border-gray-200"
                      }`}
                    />
                    <div className="flex justify-between mt-2">
                      {errors.message && (
                        <p className="text-red-600 text-sm">{errors.message}</p>
                      )}
                      <p className="text-gray-500 text-xs">
                        {form.message.length}/500
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Attachment (optional)
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="cursor-pointer flex items-center gap-2 text-indigo-600 hover:text-indigo-700 transition-colors">
                        <div className="p-2 bg-gray-50 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors">
                          <FiPaperclip />
                        </div>
                        <span>
                          {form.file ? form.file.name : "Choose file"}
                        </span>
                        <input
                          type="file"
                          name="file"
                          accept=".jpg,.png,.pdf,.csv"
                          onChange={handleChange}
                          className="hidden"
                        />
                      </label>
                      {form.file && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, file: null })}
                          className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                        >
                          <FiX />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Supports JPG, PNG, PDF, CSV (max 5MB)
                    </p>
                  </div>

                  <div className="pt-2">
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white py-3.5 px-4 rounded-xl font-medium shadow-lg hover:shadow-blue-500/20 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 relative overflow-hidden"
                    >
                      {/* Button shine effect */}
                      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent hover:translate-x-full transition-transform duration-1000"></div>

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
                          Submitting...
                        </>
                      ) : (
                        <>
                          <FiSend />
                          Submit Ticket
                        </>
                      )}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default HelpDesk;
