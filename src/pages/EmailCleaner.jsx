import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  UploadCloud,
  Check,
  Download,
  X,
  Loader2,
  FileText,
  ChevronRight,
  ShieldCheck,
  BarChart2,
  Clock,
  Send,
  Users,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import Cookies from "js-cookie";

export default function EmailCleaner() {
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showSample, setShowSample] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const fileInputRef = useRef(null);
  const { user } = useAuth();

  const fetchUserFiles = async () => {
    try {
      const res = await fetch(`/api/cleaner/user-files/${user.id}`);
      const data = await res.json();
      setUploadedFiles(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch user files:", error);
      toast.error("Failed to load your files. Please try again.");
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserFiles();
    }
  }, [user]);

  const handleDrag = (e) => {
    e.preventDefault(); // ✅ ensures drop is allowed
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0])
      handleFileValidation(e.dataTransfer.files[0]);
  };

  const handleFileValidation = (file) => {
    if (file && (file.type === "text/csv" || file.name.endsWith(".csv"))) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size exceeds 10MB limit", {
          position: "top-center",
          duration: 2000,
        });
        return;
      }
      setFile(file);
      toast.success("File selected successfully", {
        position: "top-center",
        duration: 2000,
      });
    } else {
      toast.error("Please upload a CSV file", {
        position: "top-center",
        duration: 2000,
      });
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) handleFileValidation(e.target.files[0]);
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast("File removed", {
      position: "top-center",
      duration: 1500,
      icon: <X className="w-5 h-5 text-red-500" />,
    });
  };

  const submitFile = async () => {
    if (!file) {
      toast.error("Please select a file first", {
        position: "top-center",
        duration: 2000,
      });
      return;
    }

    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("userId", user.id);

    try {
      const response = await fetch("/api/cleaner/upload", {
        method: "POST",
        body: formData,
        credentials: "include", // Session-based auth
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      toast.success("File submitted successfully!", {
        position: "top-center",
        duration: 2500,
        description: "Our team will process it and notify you when ready.",
      });

      setFile(null);
      fetchUserFiles();
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload file. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadSample = () => {
    const content =
      "email,name,company\njohn@example.com,John Doe,Acme Inc\njane@example.com,Jane Smith,XYZ Corp\nmichael@techcompany.com,Michael Brown,Tech Innovations Ltd\nsarah@startup.io,Sarah Johnson,StartUp Ventures\n";
    const blob = new Blob([content], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-email-list.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Sample CSV downloaded", {
      position: "top-center",
      duration: 2000,
    });
  };

  const fadeIn = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.6 } },
  };

  const slideUp = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

  const scaleUp = {
    hidden: { scale: 0.95, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: { duration: 0.4, ease: "easeOut" },
    },
  };

  const popIn = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: { type: "spring", damping: 12 },
    },
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "uploaded":
        return "bg-yellow-100 text-yellow-800";
      case "processing":
        return "bg-blue-100 text-blue-800";
      case "cleaned":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 p-4 md:p-8 overflow-hidden relative">
      {/* Floating particles background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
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

      {/* Main Content */}
      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeIn}
          className="mb-8 md:mb-12 text-center"
        >
          <motion.h2
            variants={slideUp}
            className="text-3xl md:text-4xl font-bold text-gray-800 mb-4"
          >
            Professional Email List Cleaning
          </motion.h2>
          <motion.p
            variants={slideUp}
            className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto"
          >
            Upload your email list and we'll verify, deduplicate, and clean it
            for optimal deliverability.
          </motion.p>
        </motion.div>

        {/* Stats Banner */}
        <motion.div
          variants={slideUp}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 md:p-6 mb-8 shadow-sm border border-blue-100 flex flex-wrap justify-center gap-4 md:gap-8"
        >
          {[
            {
              icon: <Send className="w-5 h-5 text-blue-600" />,
              value: "98.7%",
              label: "Deliverability",
            },
            {
              icon: <Users className="w-5 h-5 text-indigo-600" />,
              value: "2.4M+",
              label: "Emails Processed",
            },
            {
              icon: <Check className="w-5 h-5 text-green-600" />,
              value: "99.9%",
              label: "Accuracy",
            },
            {
              icon: <Clock className="w-5 h-5 text-cyan-600" />,
              value: "< 5 min",
              label: "Avg. Processing",
            },
          ].map((stat, index) => (
            <motion.div
              key={index}
              className="flex flex-col items-center"
              variants={popIn}
              transition={{ delay: 0.3 + index * 0.1 }}
            >
              <div className="flex items-center gap-2 mb-1">
                {stat.icon}
                <span className="text-xl font-bold text-gray-800">
                  {stat.value}
                </span>
              </div>
              <span className="text-xs text-gray-500">{stat.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          <div className="lg:col-span-2">
            {/* ===== Card: Upload ===== */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={scaleUp}
              transition={{ delay: 0.2 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/80 p-6 md:p-8"
            >
              {/* Header */}
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600">
                  <UploadCloud className="w-6 h-6 md:w-7 md:h-7" />
                </div>
                <div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-800">
                    Upload Your Email List
                  </h3>
                  <p className="text-sm md:text-base text-gray-500">
                    CSV files only. Maximum file size: 10MB
                  </p>
                </div>
              </div>

              {/* Dropzone */}
              <motion.div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className="relative"
                whileHover={{ scale: 1.01 }}
              >
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-input"
                  disabled={isSubmitting}
                  ref={fileInputRef}
                />

                {/* Animated gradient border wrapper */}
                <div className="relative rounded-xl p-[2px]">
                  {/* Conic gradient border (animated) */}
                  <motion.div
                    aria-hidden
                    className="absolute inset-0 rounded-xl pointer-events-none"
                    style={{
                      background:
                        "conic-gradient(from 0deg, rgba(59,130,246,0.35), rgba(99,102,241,0.35), rgba(59,130,246,0.35))",
                      filter: "blur(4px)",
                    }}
                    animate={{
                      rotate: dragActive ? 360 : 0,
                      opacity: dragActive ? 1 : 0.35,
                    }}
                    transition={{
                      duration: dragActive ? 6 : 0.4,
                      repeat: dragActive ? Infinity : 0,
                      ease: "linear",
                    }}
                  />

                  {/* Inner dash area */}
                  <div
                    className={`relative z-0 block overflow-hidden rounded-[10px] border-2 border-dashed transition-all duration-300
    ${
      dragActive
        ? "border-blue-500 bg-blue-50/60 shadow-inner"
        : file
        ? "border-emerald-500 bg-emerald-50/60"
        : "border-gray-300 bg-gray-50/50 hover:border-blue-400"
    }`}
                  >
                    {/* soft glass backdrop */}
                    <div className="absolute inset-0 bg-white/40 backdrop-blur-sm pointer-events-none" />

                    {/* Scanner sweep */}
                    <motion.div
                      aria-hidden
                      className="pointer-events-none absolute -left-1/3 top-0 w-1/3 h-full"
                      style={{
                        background:
                          "linear-gradient(90deg, transparent, rgba(59,130,246,0.15), transparent)",
                      }}
                      animate={{ x: ["-40%", "140%"] }}
                      transition={{
                        duration: dragActive ? 1.6 : 2.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    />

                    <div className="relative z-10 flex flex-col items-center justify-center p-8 md:p-12">
                      <motion.div
                        animate={{ y: dragActive ? [-3, 3, -3] : 0 }}
                        transition={{
                          duration: 1.5,
                          repeat: dragActive ? Infinity : 0,
                          ease: "easeInOut",
                        }}
                      >
                        <UploadCloud
                          className={`w-12 h-12 md:w-14 md:h-14 mb-4 ${
                            dragActive
                              ? "text-blue-500 animate-pulse"
                              : file
                              ? "text-emerald-500"
                              : "text-gray-400"
                          }`}
                        />
                      </motion.div>

                      <p className="text-lg md:text-xl font-semibold text-gray-800 text-center">
                        {file ? file.name : "Drag & drop your CSV file here"}
                      </p>
                      <p className="text-sm md:text-base text-gray-500 mt-2 text-center">
                        {file ? "Ready to submit" : "or click to browse files"}
                      </p>

                      {!file && (
                        <motion.div
                          className="mt-5"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.35 }}
                        >
                          <Button
                            type="button"
                            variant="outline"
                            onClick={(e) => {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }}
                            className="relative px-6 py-3 overflow-hidden group"
                          >
                            {/* shimmer */}
                            <span className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                            Select File
                          </Button>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>

                {/* remove chip */}
                <AnimatePresence>
                  {file && (
                    <motion.button
                      type="button"
                      onClick={removeFile}
                      className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white shadow-lg hover:bg-gray-50"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <X className="w-5 h-5 text-gray-500" />
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* blue overlay when dragging */}
                <AnimatePresence>
                  {dragActive && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.12 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 w-full h-full bg-blue-500 rounded-xl pointer-events-none"
                    />
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mt-8">
                {/* Primary CTA */}
                <motion.button
                  type="button"
                  onClick={submitFile}
                  disabled={!file || isSubmitting}
                  className="
                    group relative overflow-hidden w-full h-14 rounded-xl
                    text-white text-lg font-semibold
                    shadow-lg hover:shadow-xl
                    disabled:opacity-60 disabled:cursor-not-allowed
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50
                  "
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  {/* solid gradient background (never turns white) */}
                  <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700" />

                  {/* soft outer glow */}
                  <motion.span
                    className="pointer-events-none absolute -inset-1 rounded-xl"
                    initial={{ boxShadow: "0 0 0px rgba(59,130,246,0)" }}
                    animate={{ boxShadow: "0 0 26px rgba(59,130,246,0.28)" }}
                    transition={{
                      repeat: Infinity,
                      duration: 2.1,
                      repeatType: "mirror",
                    }}
                  />

                  {/* shimmer sweep on hover */}
                  <span className="absolute inset-0 translate-x-[-120%] group-hover:translate-x-[120%] transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />

                  <span className="relative z-10 flex items-center justify-center gap-3">
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-5 w-5" />
                        Clean My Email List
                      </>
                    )}
                  </span>
                </motion.button>

                {/* Secondary / Download Sample */}
                <motion.button
                  type="button"
                  onClick={downloadSample}
                  disabled={isSubmitting /* or keep always enabled */}
                  className="
                    group relative overflow-hidden w-full h-14 rounded-xl
                    text-blue-900 text-lg font-semibold
                    bg-white/70 backdrop-blur
                    border border-slate-200
                    shadow-sm hover:shadow-md
                    disabled:opacity-50 disabled:text-slate-400 disabled:border-slate-200
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40
                  "
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  {/* subtle glass gradient */}
                  <span className="absolute inset-0 pointer-events-none rounded-xl bg-gradient-to-r from-white/60 to-white/30" />

                  {/* shimmer */}
                  <span className="absolute inset-0 translate-x-[-120%] group-hover:translate-x-[120%] transition-transform duration-800 bg-gradient-to-r from-transparent via-slate-500/15 to-transparent" />

                  <span className="relative z-10 flex items-center justify-center gap-3">
                    <FileText className="h-5 w-5" />
                    Download Sample
                  </span>
                </motion.button>
              </div>
            </motion.div>

            {/* ===== Card: Upload History ===== */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={scaleUp}
              transition={{ delay: 0.3 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/80 p-6 md:p-8 mt-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Your Upload History
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchUserFiles}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </Button>
              </div>

              <div className="overflow-x-auto rounded-xl ring-1 ring-gray-200/70">
                <table className="w-full text-sm">
                  <thead className="bg-gradient-to-r from-gray-50 to-white">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-gray-700">
                        File Name
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-700">
                        Upload Date
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-700">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-700">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {uploadedFiles.length === 0 ? (
                      <tr>
                        <td
                          colSpan="4"
                          className="text-center p-8 text-gray-500"
                        >
                          No files uploaded yet. Upload a CSV file to get
                          started.
                        </td>
                      </tr>
                    ) : (
                      uploadedFiles.map((file, idx) => (
                        <motion.tr
                          key={idx}
                          className="hover:bg-gray-50/70"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.02 * idx }}
                        >
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span className="font-medium text-gray-800">
                                {file.file_name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {(() => {
                              const raw = file.uploaded_at ?? file.created_at; // support both
                              if (!raw) return "—";
                              const d = new Date(raw);
                              return isNaN(d) ? "—" : d.toLocaleString(); // or .toLocaleDateString()
                            })()}
                          </td>
                          <td className="px-4 py-3">
                            {file.file_status === "processing" ? (
                              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gray-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-gray-500"></span>
                                </span>
                                Processing…
                              </span>
                            ) : (
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                  file.file_status
                                )}`}
                              >
                                {file.file_status}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {file.file_status === "cleaned" ? (
                              <a
                                href={`/api/cleaner/download/${file.id}`}
                                className="relative inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-800"
                                download
                              >
                                <span className="absolute inset-x-0 -bottom-1 h-[2px] bg-blue-600/0 group-hover:bg-blue-600/60 transition-colors" />
                                <Download className="w-4 h-4" />
                                Download
                              </a>
                            ) : (
                              <div className="flex items-center gap-2 text-gray-500">
                                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                <span>Processing…</span>
                              </div>
                            )}
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
          {/* Right Column - Info Area */}
          <div className="space-y-6 md:space-y-8">
            {/* How It Works */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={scaleUp}
              transition={{ delay: 0.4 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/80 p-6 md:p-8"
            >
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <BarChart2 className="w-5 h-5 text-blue-600" />
                How It Works
              </h3>
              <div className="space-y-6">
                {[
                  {
                    step: "1",
                    title: "Upload Your CSV",
                    desc: "Simply drag & drop your email list file",
                    icon: <UploadCloud className="w-5 h-5 text-blue-600" />,
                    color: "from-blue-50 to-blue-100",
                  },
                  {
                    step: "2",
                    title: "We Process It",
                    desc: "Our system verifies each email address",
                    icon: <ShieldCheck className="w-5 h-5 text-indigo-600" />,
                    color: "from-indigo-50 to-indigo-100",
                  },
                  {
                    step: "3",
                    title: "Get Cleaned File",
                    desc: "Download your verified email list",
                    icon: <Download className="w-5 h-5 text-purple-600" />,
                    color: "from-purple-50 to-purple-100",
                  },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    className="flex gap-4"
                    whileHover={{ x: 5 }}
                    variants={popIn}
                    transition={{ delay: 0.5 + index * 0.1 }}
                  >
                    <div
                      className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-lg font-bold text-gray-700`}
                    >
                      {item.step}
                    </div>
                    <div>
                      <h4 className="text-base font-medium text-gray-800 flex items-center gap-2 mb-1">
                        {item.icon}
                        {item.title}
                      </h4>
                      <p className="text-sm text-gray-500">{item.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Benefits */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={scaleUp}
              transition={{ delay: 0.6 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/80 p-6 md:p-8"
            >
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <Check className="w-5 h-5 text-green-600" />
                Why Clean Your Email List?
              </h3>
              <ul className="space-y-3">
                {[
                  "Improve email deliverability",
                  "Reduce bounce rates",
                  "Increase open rates",
                  "Protect sender reputation",
                  "Save money on email marketing",
                  "Comply with email regulations",
                  "Enhance campaign analytics",
                ].map((item, index) => (
                  <motion.li
                    key={index}
                    className="flex items-start gap-3"
                    whileHover={{ x: 5 }}
                    variants={popIn}
                    transition={{ delay: 0.7 + index * 0.1 }}
                  >
                    <div className="flex-shrink-0 w-5 h-5 mt-0.5 text-green-500">
                      <Check className="w-4 h-4" />
                    </div>
                    <span className="text-sm text-gray-700">{item}</span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            {/* Sample CSV */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={scaleUp}
              transition={{ delay: 0.8 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/80 p-6 md:p-8"
            >
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-600" />
                Need a Sample?
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Download our sample CSV file to see the correct format.
              </p>

              <motion.button
                type="button"
                onClick={downloadSample}
                disabled={isSubmitting /* or keep always enabled */}
                className="
                    group relative overflow-hidden w-full h-14 rounded-xl
                    text-blue-900 text-lg font-semibold
                    bg-white/70 backdrop-blur
                    border border-slate-200
                    shadow-sm hover:shadow-md
                    disabled:opacity-50 disabled:text-slate-400 disabled:border-slate-200
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40
                  "
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                {/* subtle glass gradient */}
                <span className="absolute inset-0 pointer-events-none rounded-xl bg-gradient-to-r from-white/60 to-white/30" />

                {/* shimmer */}
                <span className="absolute inset-0 translate-x-[-120%] group-hover:translate-x-[120%] transition-transform duration-800 bg-gradient-to-r from-transparent via-slate-500/15 to-transparent" />

                <span className="relative z-10 flex items-center justify-center gap-3">
                  <FileText className="h-5 w-5" />
                  Download Sample
                </span>
              </motion.button>

              <button
                onClick={() => setShowSample(!showSample)}
                className="mt-4 text-sm text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
              >
                {showSample ? "Hide" : "Show"} sample format
                <ChevronRight
                  className={`w-4 h-4 transition-transform ${
                    showSample ? "rotate-90" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {showSample && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 overflow-hidden"
                  >
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <pre className="text-sm text-gray-800 font-mono overflow-x-auto">
                        {`email,name,company\njohn@example.com,John Doe,Acme Inc\njane@example.com,Jane Smith,XYZ Corp\nmichael@techcompany.com,Michael Brown,Tech Innovations Ltd\nsarah@startup.io,Sarah Johnson,StartUp Ventures\n`}
                      </pre>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
