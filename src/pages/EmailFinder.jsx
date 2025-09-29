import React, { useState, useRef, useEffect } from "react";
import API from "../utils/api";
import {
  FiUser,
  FiGlobe,
  FiMail,
  FiCopy,
  FiRefreshCw,
  FiSearch,
  FiClock,
  FiChevronDown,
  FiCheck,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useCredit } from "../context/CreditContext";
import Cookies from "js-cookie"; // install with: npm i js-cookie

export default function EmailFinder() {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [emailFormat, setEmailFormat] = useState("first.last");
  const [confidence, setConfidence] = useState(null);
  const [showFormats, setShowFormats] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const domainInputRef = useRef(null);
  const { user } = useAuth();
  const { credits, fetchCredits } = useCredit();
  const PERSIST_KEY = "eb_finder_state_v1";
  const isValidDomain = (domain) => {
    // Simple regex: must have at least one dot, valid chars before/after, and a TLD (2-10 chars)
    const domainRegex = /^(?!:\/\/)([a-zA-Z0-9-_]+\.)+[a-zA-Z]{2,10}$/;
    return domainRegex.test(domain.trim());
  };

  useEffect(() => {
    const fetchFinderHistory = async () => {
      try {
        const res = await API.get(`/finder/history/${user.id}`);
        if (res.data.success) {
          setHistory(
            res.data.history.map((item) => ({
              ...item,
              timestamp: new Date(item.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
              date: new Date(item.created_at).toLocaleDateString(),
            }))
          );
        }
      } catch (err) {
        console.error("Failed to load finder history:", err);
      }
    };

    if (user?.id) fetchFinderHistory();
  }, [user]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(PERSIST_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (typeof s.name === "string") setName(s.name);
      if (typeof s.domain === "string") setDomain(s.domain);
      if (typeof s.result === "string" || s.result === null)
        setResult(s.result);
      if (typeof s.confidence === "string" || s.confidence === null)
        setConfidence(s.confidence);
      if (Array.isArray(s.history)) setHistory(s.history);
      if (typeof s.showHistory === "boolean") setShowHistory(s.showHistory);
      if (typeof s.emailFormat === "string") setEmailFormat(s.emailFormat);
    } catch (e) {
      console.warn("Finder: failed to restore state", e);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const payload = {
        name,
        domain,
        result,
        confidence,
        history,
        showHistory,
        emailFormat,
      };
      localStorage.setItem(PERSIST_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn("Finder: failed to persist state", e);
    }
  }, [name, domain, result, confidence, history, showHistory, emailFormat]);

  const emailFormats = [
    { id: "first.last", label: "first.last@domain" },
    { id: "firstl", label: "firstl@domain" },
    { id: "f.last", label: "f.last@domain" },
    { id: "flast", label: "flast@domain" },
    { id: "first_last", label: "first_last@domain" },
  ];

  const handleFind = async () => {
    if (!name || !domain) return;

    setIsLoading(true);
    try {
      const response = await API.post(
        "/finder/find",
        {
          name,
          domain,
          userId: user.id,
        },
        {
          withCredentials: true,
        }
      );

      if (response.data.found) {
        const email = response.data.email;
        const conf = response.data.confidence || "valid"; // "valid" or "risky"

        setResult(email);
        setConfidence(conf);

        const newEntry = {
          name,
          domain,
          found_email: email, // ✅ match API
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          date: new Date().toLocaleDateString(),
          confidence: conf,
        };
        setHistory((prev) => [newEntry, ...prev].slice(0, 10));
        await fetchCredits();
      } else {
        setResult("Employee not a part of that company.");
        setConfidence(null);
        await fetchCredits();
      }
    } catch (err) {
      console.error("Finder error:", err);

      if (err.response?.status === 403 && err.response.data?.error) {
        setResult(err.response.data.error); // e.g. Not enough credits
      } else if (err.response?.data?.error) {
        setResult(err.response.data.error);
      } else {
        setResult("Something went wrong. Please try again later.");
      }

      setConfidence(null);
    } finally {
      setIsLoading(false);
    }
  };

  const generateEmail = (first, last, domain, format) => {
    if (!first || !last) return "";

    const cleanDomain = domain.replace(/^www\.|https?:\/\//, "");
    const f = first.toLowerCase();
    const l = last.toLowerCase();

    switch (format) {
      case "first.last":
        return `${f}.${l}@${cleanDomain}`;
      case "firstl":
        return `${f}${l[0]}@${cleanDomain}`;
      case "f.last":
        return `${f[0]}.${l}@${cleanDomain}`;
      case "flast":
        return `${f[0]}${l}@${cleanDomain}`;
      case "first_last":
        return `${f}_${l}@${cleanDomain}`;
      default:
        return `${f}.${l}@${cleanDomain}`;
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast("Email copied to clipboard!");
  };

  const clearForm = () => {
    setName("");
    setDomain("");
    setResult(null);
    setConfidence(null);
    try {
      // Either remove the saved state entirely, or let the save-effect write the cleared state.
      localStorage.removeItem(PERSIST_KEY);
    } catch {}
  };

  const toast = (message) => {
    const toast = document.createElement("div");
    toast.className =
      "fixed top-4 right-4 bg-gray-800 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2";
    toast.innerHTML = `
        <div class="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-white" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
          </svg>
        </div>
        <span>${message}</span>
      `;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  };

  const fadeIn = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const scaleUp = {
    hidden: { scale: 0.95, opacity: 0 },
    visible: { scale: 1, opacity: 1, transition: { duration: 0.4 } },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-12 px-4 relative overflow-hidden">
      {/* Floating particles background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-blue-100/50"
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              width: Math.random() * 10 + 2,
              height: Math.random() * 10 + 2,
            }}
            animate={{
              y: [0, Math.random() * 80 - 40],
              opacity: [0.3, 0.7, 0.3],
            }}
            transition={{
              duration: Math.random() * 8 + 8,
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeIn}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white mb-4">
            <FiMail className="w-8 h-8" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            Professional Email Finder
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Find work email addresses based on name and company domain
          </p>

          <p className="text-sl text-gray-500 mt-3 mb-2">
            🔹 <span className="font-semibold text-indigo-600">5 credits</span>{" "}
            per search
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          animate="visible"
          variants={scaleUp}
          className="bg-white rounded-2xl shadow-xl overflow-hidden"
        >
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left Column - Inputs */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <FiUser className="w-5 h-5" />
                    </div>
                    <input
                      type="text"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && domainInputRef.current) {
                          domainInputRef.current.focus();
                        }
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Domain
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <FiGlobe className="w-5 h-5" />
                    </div>
                    <input
                      ref={domainInputRef}
                      type="text"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., example.com"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleFind();
                        }
                      }}
                    />
                  </div>
                </div>

                {/* <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email Format</label>
                    <div className="relative">
                      <button
                        onClick={() => setShowFormats(!showFormats)}
                        className="w-full flex items-center justify-between py-3 px-4 border border-gray-300 rounded-lg bg-white"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-gray-700">
                            {emailFormats.find(f => f.id === emailFormat)?.label}
                          </span>
                        </div>
                        <FiChevronDown className={`text-gray-500 transition-transform ${showFormats ? 'rotate-180' : ''}`} />
                      </button>
                  
                      <AnimatePresence>
                        {showFormats && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden"
                          >
                            <div className="py-1">
                              {emailFormats.map((format) => (
                                <button
                                  key={format.id}
                                  onClick={() => {
                                    setEmailFormat(format.id);
                                    setShowFormats(false);
                                  }}
                                  className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between ${
                                    emailFormat === format.id 
                                      ? 'bg-blue-50 text-blue-600' 
                                      : 'hover:bg-gray-50 text-gray-700'
                                  }`}
                                >
                                  <span>{format.label}</span>
                                  {emailFormat === format.id && <FiCheck className="text-blue-600" />}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div> */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    onClick={handleFind}
                    disabled={
                      !name ||
                      name.length < 3 ||
                      !isValidDomain(domain) ||
                      isLoading
                    }
                    className={`flex-1 py-3 px-6 rounded-lg font-medium flex items-center justify-center gap-2 transition-all ${
                      isLoading ||
                      !name ||
                      name.length < 3 ||
                      !isValidDomain(domain)
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg"
                    }`}
                  >
                    {isLoading ? (
                      <>
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                            ease: "linear",
                          }}
                        >
                          <FiRefreshCw />
                        </motion.span>
                        Searching...
                      </>
                    ) : (
                      <>
                        <FiSearch />
                        Find Email
                      </>
                    )}
                  </button>

                  <button
                    onClick={clearForm}
                    className="py-3 px-6 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 text-gray-700 transition"
                  >
                    Clear
                  </button>
                </div>
                {domain && !isValidDomain(domain) && (
                  <p className="mt-2 text-sm font-medium text-red-600 flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                    <svg
                      className="w-4 h-4 text-red-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    Please enter a valid domain (e.g.,{" "}
                    <span className="font-semibold">example.com</span>)
                  </p>
                )}
              </div>
              {/* Right Column - Results */}
              <div className="space-y-6">
                <AnimatePresence>
                  {(isLoading || result !== null) && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100 p-6"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">
                            Email Result
                          </h3>
                          <p className="text-sm text-gray-600">
                            {result?.includes("@")
                              ? "We found a matching email address"
                              : "Search result"}
                          </p>
                        </div>
                        <div className="bg-white p-2 rounded-lg shadow-sm">
                          <FiMail className="text-indigo-600 text-xl" />
                        </div>
                      </div>

                      {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-8">
                          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                          <p className="text-gray-600">
                            Searching database for matching email...
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200 mb-4">
                            <div
                              className={`font-mono text-lg ${
                                result?.includes("@")
                                  ? "text-gray-800"
                                  : "text-red-600"
                              }`}
                            >
                              {result}
                            </div>
                            {result?.includes("@") && (
                              <button
                                onClick={() => copyToClipboard(result)}
                                className="text-indigo-600 hover:text-indigo-800 p-2 rounded-full hover:bg-indigo-50"
                                title="Copy to clipboard"
                              >
                                <FiCopy className="w-5 h-5" />
                              </button>
                            )}
                          </div>

                          {confidence && (
                            <div className="mt-4">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-sm font-medium text-gray-600">
                                  Confidence:
                                </span>
                                <span
                                  className={`text-sm font-bold ${
                                    confidence === "valid"
                                      ? "text-green-600"
                                      : confidence === "risky"
                                      ? "text-amber-600"
                                      : "text-red-600"
                                  }`}
                                >
                                  {confidence === "valid"
                                    ? "High (Valid)"
                                    : "Low (Catch-All)"}
                                </span>
                              </div>

                              {typeof result === "string" &&
                                !result.includes("@") && (
                                  <p className="mt-2 text-xs text-gray-500">
                                    {result}
                                  </p>
                                )}
                              {confidence === "risky" && (
                                <p className="mt-2 text-xs text-gray-500">
                                  This domain is catch-all. The mailbox may
                                  exist, but we cannot guarantee it.
                                </p>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* History Section */}
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-2 text-gray-700">
                      <FiClock className="text-gray-500" />
                      <span className="font-medium">Search History</span>
                      <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
                        {history.length}
                      </span>
                    </div>
                    <FiChevronDown
                      className={`text-gray-500 transition-transform ${
                        showHistory ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {showHistory && history.length > 0 && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-gray-200"
                      >
                        <div className="max-h-60 overflow-y-auto">
                          {history.map((item, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="flex justify-between items-center p-4 border-b border-gray-100 hover:bg-gray-50 last:border-0"
                            >
                              <div>
                                <div className="font-medium text-gray-800">
                                  {item.name}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {item.domain}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono text-sm text-blue-600">
                                  {item.found_email}
                                </div>
                                <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                                  <span>{item.timestamp}</span>
                                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                                  <span>{item.date}</span>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Section */}
        <motion.div
          className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4"
          initial="hidden"
          animate="visible"
          variants={fadeIn}
          transition={{ delay: 0.2 }}
        >
          {[
            { icon: <FiMail />, value: "98.7%", label: "Accuracy Rate" },
            { icon: <FiClock />, value: "< 1s", label: "Avg. Search Time" },
            { icon: <FiUser />, value: "2.4M+", label: "Profiles Indexed" },
            { icon: <FiGlobe />, value: "500K+", label: "Company Domains" },
          ].map((stat, index) => (
            <motion.div
              key={index}
              className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 flex flex-col items-center text-center"
              variants={scaleUp}
              transition={{ delay: 0.3 + index * 0.1 }}
            >
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
                {stat.icon}
              </div>
              <div className="text-2xl font-bold text-gray-800 mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-gray-600">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Footer */}
        <motion.div
          className="mt-12 text-center text-gray-500 text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p>
            Professional Email Finder is part of the EndBounce suite of email
            tools
          </p>
          <p className="mt-1">
            © {new Date().getFullYear()} EndBounce. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
