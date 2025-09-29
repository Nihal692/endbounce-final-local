import React, { useEffect, useState, useRef } from "react";
import API from "../utils/api";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiKey,
  FiRefreshCw,
  FiCopy,
  FiCode,
  FiZap,
  FiServer,
  FiCpu,
  FiLink,
  FiBookOpen,
} from "react-icons/fi";
import { Tooltip } from "react-tooltip";
import anime from "animejs";
import SyntaxHighlighter from "react-syntax-highlighter";
import { atomOneDark } from "react-syntax-highlighter/dist/esm/styles/hljs";

const Integrations = () => {
  const { user } = useAuth();
  const [apiKey, setApiKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("email");
  const [isGenerating, setIsGenerating] = useState(false);
  const particlesRef = useRef(null);

  useEffect(() => {
    const fetchKey = async () => {
      setIsLoading(true);
      try {
        const res = await API.get("/integrations/key", {
          withCredentials: true,
        });
        setApiKey(res.data.apiKey);
      } catch (err) {
        console.error("API key fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchKey();
  }, [user]);

  // Particle animation for background
  useEffect(() => {
    if (!particlesRef.current) return;

    const createParticle = () => {
      const particle = document.createElement("div");
      particle.style.position = "absolute";
      particle.style.width = `${Math.random() * 3 + 1}px`;
      particle.style.height = particle.style.width;
      particle.style.background = "rgba(99, 102, 241, 0.1)";
      particle.style.borderRadius = "50%";
      particle.style.top = `${Math.random() * 100}%`;
      particle.style.left = `${Math.random() * 100}%`;
      particlesRef.current.appendChild(particle);

      anime({
        targets: particle,
        translateX: `${(Math.random() - 0.5) * 50}px`,
        translateY: `${(Math.random() - 0.5) * 50}px`,
        opacity: [0, 0.4, 0],
        duration: Math.random() * 4000 + 3000,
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

  const regenerateKey = async () => {
    try {
      setIsGenerating(true);
      const res = await API.post("/integrations/regenerate", null, {
        withCredentials: true,
      });
      setApiKey(res.data.apiKey);
      setCopied(false);

      // Animation for regeneration
      anime({
        targets: ".api-key-card",
        backgroundColor: ["#f0fdf4", "#dcfce7", "#f0fdf4"],
        duration: 1000,
        easing: "easeInOutQuad",
      });
    } catch (err) {
      console.error("API key regeneration failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    anime({
      targets: ".copy-btn",
      scale: [1, 1.2, 1],
      duration: 600,
      easing: "easeInOutQuad",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const apiExamples = {
    email: `POST https://api.EndBounce.com/v1/verify-email
Headers:
  Content-Type: application/json
  x-api-key: ${apiKey || "<your_api_key>"}

Body:
{
  "email": "someone@example.com",
  "validate_mx": true,
  "check_disposable": true
}`,
    bulk: `POST https://api.EndBounce.com/v1/verify-bulk
Headers:
  Content-Type: application/json
  x-api-key: ${apiKey || "<your_api_key>"}

Body:
{
  "emails": [
    "user1@example.com",
    "user2@example.com"
  ],
  "async": true,
  "webhook": "https://yourdomain.com/webhook"
}`,
    status: `GET https://api.EndBounce.com/v1/credits
Headers:
  x-api-key: ${apiKey || "<your_api_key>"}

Response:
{
  "total_credits": 5000,
  "used_credits": 1200,
  "remaining_credits": 3800
}`,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6 relative overflow-hidden">
      {/* Animated particles background */}
      <div
        ref={particlesRef}
        className="absolute inset-0 overflow-hidden pointer-events-none"
      ></div>

      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-4 mb-8"
        >
          <div className="p-3 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-xl shadow-lg">
            <FiCode className="text-white text-2xl" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-800">
              API Access & Integrations
            </h2>
            <p className="text-gray-600">
              Connect EndBounce to your applications with our powerful API
            </p>
          </div>
        </motion.div>

        {/* API Key Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="api-key-card bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden mb-8 border border-gray-200/50"
        >
          <div className="p-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
            <h3 className="text-xl font-semibold">Your API Key</h3>
            <p className="text-indigo-100">Keep this secret and secure</p>
          </div>
          <div className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <FiKey className="text-indigo-600 w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700">
                        API Key
                      </span>
                      <span className="text-xs bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 px-2 py-1 rounded-full border border-green-200">
                        {isLoading ? "Loading..." : "Active"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Use this key to authenticate your API requests
                    </p>
                  </div>
                </div>
                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-200">
                  <div className="flex items-center justify-between">
                    <code className="font-mono text-sm break-all text-gray-800">
                      {isLoading ? "••••••••••••••••••••••••••••••••" : apiKey}
                    </code>
                    <motion.button
                      onClick={copyToClipboard}
                      disabled={isLoading || !apiKey}
                      className="copy-btn flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 text-sm transition-all disabled:opacity-50 shadow-sm"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      data-tooltip-id="copy-tooltip"
                    >
                      <FiCopy className="w-4 h-4" />
                      {copied ? "Copied!" : "Copy"}
                    </motion.button>
                  </div>
                </div>
              </div>
              <motion.button
                onClick={regenerateKey}
                disabled={isLoading || isGenerating}
                className="mt-12 flex items-center justify-center gap-3 px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isGenerating ? (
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
                ) : (
                  <FiRefreshCw className="w-5 h-5" />
                )}
                Regenerate Key
              </motion.button>
            </div>
            <p className="text-xs text-gray-500 mt-4 flex items-center gap-2">
              <span className="text-red-500">⚠️</span>
              Warning: Regenerating will invalidate your current key. Update all
              integrations using this key.
            </p>
          </div>
        </motion.div>

        {/* API Documentation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden border border-gray-200/50"
        >
          <div className="p-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
            <h3 className="text-xl font-semibold">API Documentation</h3>
            <p className="text-indigo-100">
              Examples and guides for integrating with EndBounce
            </p>
          </div>
          <div className="p-6">
            {/* Tabs */}
            <div className="flex border-b border-gray-200 mb-6">
              {[
                { id: "email", label: "Email Verification", icon: FiCpu },
                { id: "bulk", label: "Bulk Verification", icon: FiServer },
                { id: "status", label: "Account Status", icon: FiBookOpen },
              ].map((tab) => (
                <motion.button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-3 font-medium text-sm border-b-2 transition-all ${
                    activeTab === tab.id
                      ? "text-indigo-600 border-indigo-600"
                      : "text-gray-500 hover:text-gray-700 border-transparent"
                  }`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </motion.button>
              ))}
            </div>

            {/* Code Example */}
            <div className="mb-8 rounded-xl overflow-hidden">
              <SyntaxHighlighter
                language="javascript"
                style={atomOneDark}
                customStyle={{
                  borderRadius: "0.75rem",
                  fontSize: "0.9rem",
                  padding: "1.5rem",
                  background: "rgba(40, 44, 52, 0.95)",
                  backdropFilter: "blur(10px)",
                }}
                showLineNumbers
              >
                {apiExamples[activeTab]}
              </SyntaxHighlighter>
            </div>

            {/* Integration Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: FiZap,
                  title: "Zapier Integration",
                  description:
                    "Connect EndBounce to 5,000+ apps with our Zapier integration.",
                  link: "View Zapier docs →",
                  color: "from-purple-500 to-pink-500",
                },
                {
                  icon: FiServer,
                  title: "Webhooks",
                  description:
                    "Receive real-time notifications when bulk jobs complete.",
                  link: "Webhook guide →",
                  color: "from-blue-500 to-cyan-500",
                },
                {
                  icon: FiLink,
                  title: "API Reference",
                  description:
                    "Full API documentation with all endpoints and parameters.",
                  link: "View full docs →",
                  color: "from-green-500 to-emerald-500",
                },
              ].map((card, index) => (
                <motion.div
                  key={index}
                  className="p-5 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  whileHover={{ y: -5 }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className={`p-2 bg-gradient-to-r ${card.color} rounded-lg`}
                    >
                      <card.icon className="text-white w-5 h-5" />
                    </div>
                    <h4 className="font-semibold text-gray-800">
                      {card.title}
                    </h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    {card.description}
                  </p>
                  <a
                    href="#"
                    className="text-indigo-600 text-sm font-medium hover:underline inline-flex items-center gap-1"
                  >
                    {card.link}
                  </a>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      <Tooltip id="copy-tooltip" place="top" effect="solid" />
    </div>
  );
};

export default Integrations;
