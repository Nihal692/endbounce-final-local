import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from "react-dropzone";
import * as XLSX from "xlsx";
import {
  FiUpload,
  FiX,
  FiCheck,
  FiAlertCircle,
  FiClock,
  FiFile,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import { CheckCircle2, XCircle, AlertTriangle, Hash } from "lucide-react";
import API from "../utils/api";
import Modal from "react-modal";
import { useCredit } from "../context/CreditContext";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Sector,
} from "recharts";

Modal.setAppElement("#root");

// --- helpers: active slice + center counter (NO hooks inside JSX anymore) ---

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function ActiveShape(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } =
    props;
  return (
    <g filter="url(#glow)">
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={6}
      />
    </g>
  );
}

function CenterStat({ value }) {
  const [counter, setCounter] = React.useState(0);
  React.useEffect(() => {
    let raf, start;
    const duration = 600,
      from = 0,
      to = value;
    const step = (t) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      setCounter(Math.round(from + (to - from) * p));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="text-center">
        <div className="text-3xl font-extrabold text-gray-800 drop-shadow-sm">
          {counter}%
        </div>
        <div className="text-xs text-gray-500 tracking-wide">Valid</div>
      </div>
    </div>
  );
}

function CountUp({ to = 0, duration = 600, className = "" }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf, start;
    const from = 0;
    const step = (t) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      setN(Math.round(from + (to - from) * p));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return <span className={className}>{n}</span>;
}

function StatPill({ icon: Icon, label, value, percent, tone }) {
  const tones = {
    green: {
      ring: "from-green-400/40 to-emerald-600/40",
      bg: "bg-green-50",
      dot: "bg-green-500",
      text: "text-green-700",
    },
    red: {
      ring: "from-red-400/40 to-rose-600/40",
      bg: "bg-red-50",
      dot: "bg-red-500",
      text: "text-red-700",
    },
    amber: {
      ring: "from-amber-400/40 to-yellow-600/40",
      bg: "bg-yellow-50",
      dot: "bg-yellow-500",
      text: "text-yellow-700",
    },
    slate: {
      ring: "from-slate-400/40 to-slate-600/40",
      bg: "bg-gray-50",
      dot: "bg-gray-400",
      text: "text-gray-700",
    },
  }[tone];

  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 220, damping: 16 }}
      className={`relative overflow-hidden rounded-lg ${tones.bg} p-3`}
    >
      {/* soft conic ring */}
      <div
        className={`pointer-events-none absolute -inset-6 rounded-xl blur-xl opacity-60 bg-gradient-to-tr ${tones.ring}`}
        aria-hidden
      />
      <div className="relative flex items-center justify-between">
        <div className="flex items-center">
          <div
            className={`w-3 h-3 rounded-full mr-2 shadow-inner ring-2 ring-white/80 flex-none ${tones.dot}`}
          ></div>
          <div className={`flex items-center gap-1 ${tones.text}`}>
            <Icon size={16} className="opacity-80" />
            <span className="font-medium">{label}</span>
          </div>
        </div>
        <div className="font-semibold text-gray-900">
          <CountUp to={value} />{" "}
          <span className="text-gray-500 text-xs">
            (<CountUp to={Math.round(percent)} />
            %)
          </span>
        </div>
      </div>
      {/* tiny progress bar */}
      <div className="mt-2 h-1.5 w-full rounded-full bg-white/60 overflow-hidden">
        <motion.div
          className={`h-full ${tones.dot}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
          transition={{ duration: 0.6 }}
        />
      </div>
    </motion.div>
  );
}

export default function EmailVerifier() {
  const COLORS = ["#22c55e", "#ef4444", "#eab308", "#64748b"];
  const SLICE_GRADS = [
    { id: "grad-valid", from: "#22c55e", to: "#16a34a" }, // green
    { id: "grad-invalid", from: "#ef4444", to: "#dc2626" }, // red
    { id: "grad-risky", from: "#eab308", to: "#ca8a04" }, // amber
  ];
  const [requestId, setRequestId] = useState(null);
  const [email, setEmail] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [history, setHistory] = useState([]);
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [summary, setSummary] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [currentResult, setCurrentResult] = useState(null);
  const [progress, setProgress] = useState(null);
  const { credits, fetchCredits, isLoading } = useCredit();
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef(null);
  const [emailListState, setEmailListState] = useState([]);
  const availableCredits = credits?.remaining ?? 0;
  const emailCount = emailListState?.length || 0;
  const oversize = emailCount > availableCredits;
  const [storedFileMeta, setStoredFileMeta] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const pieData = summary
    ? [
        { name: "Valid", value: summary.valid },
        { name: "Invalid", value: summary.invalid },
        { name: "Risky", value: summary.risky },
      ]
    : [];

  // for the pie hover glow
  const [activeIndex, setActiveIndex] = useState(-1);
  const pollingRef = useRef(true); // 🚨 NEW
  const singlePollingRef = useRef(true);

  // derived % for the center counter
  const totalForPie = useMemo(
    () => summary?.total || pieData.reduce((a, b) => a + (b.value || 0), 0),
    [summary, pieData]
  );
  const validForPie = useMemo(
    () =>
      pieData.find((d) => d.name.toLowerCase().includes("valid"))?.value || 0,
    [pieData]
  );
  const validPct = useMemo(
    () => Math.round((validForPie / Math.max(totalForPie, 1)) * 100),
    [validForPie, totalForPie]
  );

  const user = JSON.parse(localStorage.getItem("user"));
  const userId = user?.id;

  useEffect(() => {
    // 🚨 Do not restore old results at login
    localStorage.removeItem("verifierBulkResults");
    setResults([]);
    setSummary(null);

    const fetchHistory = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("user"));
        if (!user) return;
        const res = await API.get(`/verifier/jobs/${user.id}`);
        setHistory(res.data || []);
      } catch (err) {
        console.error("Error loading history:", err);
      }
    };
    fetchHistory();
  }, []);

  const getSummary = (results) => {
    const summary = { total: results.length, valid: 0, invalid: 0, risky: 0 };

    results.forEach((item) => {
      if (item.status === "valid") summary.valid++;
      else if (item.status === "invalid") summary.invalid++;
      else summary.risky++;
    });

    return summary;
  };

  const loadResults = async (id, status = "all", offset = 0, limit = 10000) => {
    try {
      const res = await API.get(`/verifier/job/${id}/results`, {
        params: { status, offset, limit },
        validateStatus: () => true, // allow 202 to pass through
      });

      if (res.status === 202) {
        // Job not done yet, skip setting results
        return;
      }

      setResults(res.data);
      setSummary(getSummary(res.data));
      localStorage.setItem("verifierBulkResults", JSON.stringify(res.data));
    } catch (e) {
      console.error("Failed to load results:", e);
    }
  };

  const pollUntilComplete = async (id) => {
    if (!id || !pollingRef.current) return; // 🚨 respect stop flag
    try {
      const { data: s } = await API.get(`/verifier/job/${id}/status`);
      setProgress({ total: s.total, verified: s.processed });

      if (["completed", "failed", "cancelled"].includes(s.status)) {
        if (s.processed === s.total) {
          await loadResults(id);
          await fetchCredits();
          setLoading(false);
          setVerifying(false);
          localStorage.removeItem("vrf_request_id");
          pollingRef.current = false; // 🚨 stop polling
        } else {
          setTimeout(() => pollUntilComplete(id), 1500);
        }
      } else {
        setTimeout(() => pollUntilComplete(id), 1500);
      }
    } catch (err) {
      console.error("❌ Polling error:", err);
      setLoading(false);
      pollingRef.current = false; // 🚨 also stop on error
    }
  };

  const customStyles = {
    content: {
      top: "50%",
      left: "50%",
      right: "auto",
      bottom: "auto",
      marginRight: "-50%",
      transform: "translate(-50%, -50%)",
      borderRadius: "16px",
      padding: "0",
      border: "none",
      boxShadow: "0 10px 25px rgba(0, 0, 0, 0.1)",
      width: "min(90vw, 700px)", // square width
      height: "min(90vw, 700px)",
      maxWidth: "100%",
      maxHeight: "100%",
    },
    overlay: {
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
  };

  const verifySingleEmail = async (email) => {
    if (!email.trim()) return;

    if ((credits?.remaining ?? credits ?? 0) <= 0) {
      setBulkError("⚠️ Not enough credits to verify.");
      return;
    }
    setLoading(true);
    setVerifying(true);

    try {
      // 1) Kick off a single-item batch (the backend route already forwards to /batch)
      const { data } = await API.post("/verifier/email-verifier", {
        email,
        user_id: userId,
      });

      // Expect: { success, request_id, total, chunks }
      const rid = data?.request_id;
      if (!rid) {
        throw new Error("request_id not returned by server");
      }

      setRequestId(rid);
      localStorage.setItem("vrf_request_id", rid);
      setProgress({ total: 1, verified: 0 });

      // 2) Poll the job status until it’s done (respect stop flag)
      singlePollingRef.current = true; // reset at start
      let done = false;
      while (singlePollingRef.current && !done) {
        const { data: s } = await API.get(`/verifier/job/${rid}/status`);
        setProgress({ total: s.total, verified: s.processed });

        if (["completed", "cancelled", "failed"].includes(s.status)) {
          done = true;
          singlePollingRef.current = false; // 🚨 stop further polling
          break;
        }

        await delay(1000);
      }

      // 3) Load job results and pick the row for this email
      let picked = null;
      if (done) {
        const { data: rows } = await API.get(
          `/verifier/job/${rid}/results`,
          { params: { status: "all", offset: 0, limit: 100 } } // small page is enough
        );
        picked =
          rows?.find(
            (r) => String(r.email || "").toLowerCase() === email.toLowerCase()
          ) || null;
      }

      // 4) Show modal result
      if (picked) {
        setCurrentResult({
          email,
          status: String(picked.status || "risky").toLowerCase(),
          reason: picked.reason || "none",
          score: Number(picked.score ?? 0) || 0,
          timestamp: picked.verified_at || new Date().toISOString(),
        });
      } else {
        setCurrentResult({
          email,
          status: done ? "risky" : "pending",
          reason: done
            ? "Result not found in batch output"
            : "Still processing",
          score: 0,
          timestamp: new Date().toLocaleString(),
        });
      }

      setModalIsOpen(true);
      await fetchCredits();
      setEmail("");
    } catch (err) {
      console.error("Verification error:", err);
      singlePollingRef.current = false;
      setCurrentResult({
        email,
        status: "error",
        reason: "API call failed",
        score: 0,
        timestamp: new Date().toLocaleString(),
      });
      setModalIsOpen(true);
      setEmail("");
    } finally {
      singlePollingRef.current = false;
      setLoading(false);
      setVerifying(false);
      localStorage.removeItem("vrf_request_id");
    }
  };

  const handleBulkVerify = async () => {
    // credits guard
    if ((credits?.remaining ?? credits ?? 0) <= 0) {
      setCreditErrorOpen(true); // ✅ open styled modal
      return;
    }

    setLoading(true);

    // optional: still save file for superadmin history (only if a file is present right now)
    if (file) {
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("userId", userId);
        await API.post("/verifier/upload-verifier-file", formData);
      } catch (err) {
        console.error("❌ Failed to upload file to superadmin storage:", err);
        // not fatal; continue
      }
    }

    // build the email list
    let emailList = emailListState.length
      ? emailListState
      : JSON.parse(localStorage.getItem("vrf_email_list") || "[]");

    try {
      // if still nothing and file is present now, parse it
      if (!emailList.length && file) {
        const fileEmails = await processFile(file);
        emailList = [
          ...new Set(fileEmails.map((e) => String(e).trim().toLowerCase())),
        ].filter((e) => e.includes("@"));
      }

      if (emailList.length === 0) {
        setLoading(false);
        setBulkError("❌ No valid emails found in the file.");
        return;
      }

      // 🚨 New guard here
      if (emailList.length > availableCredits) {
        setLoading(false);
        setPreviewOpen(false); // close preview
        setBulkError(
          `❌ You only have ${availableCredits} credits, but the file requires ${emailList.length}.`
        );
        return;
      }
    } catch (error) {
      console.error("Error processing file:", error);
      setLoading(false);
      return;
    }

    setSummary(null);
    // queue everything on server
    try {
      const { data } = await API.post("/verifier/batch", {
        emails: emailList,
        user_id: userId,
        file_name: storedFileMeta?.name || file?.name || "Bulk Upload",
      });

      const { request_id, total } = data;
      setRequestId(request_id);
      localStorage.setItem("vrf_request_id", request_id); // resume if user navigates away
      setVerifying(true);

      setProgress({ total, verified: 0 });
      pollingRef.current = true;
      pollUntilComplete(request_id);
    } catch (err) {
      console.error("❌ Failed to queue emails (bulk):", err);
      setLoading(false);
    }
  };

  const processFile = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = e.target.result;
          const workbook = XLSX.read(data, { type: "array" });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

          const emails = jsonData
            .flat()
            .filter(
              (cell) => cell && typeof cell === "string" && cell.includes("@")
            );

          resolve(emails);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = (error) => {
        reject(error);
      };

      reader.readAsArrayBuffer(file);
    });
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    setDragActive(false);
    if (acceptedFiles.length > 0) {
      const f = acceptedFiles[0];
      setFile(f);
      setStoredFileMeta({ name: f.name, size: f.size });
      if (fileInputRef.current) fileInputRef.current.value = null;

      try {
        const list = await processFile(f);
        const unique = [
          ...new Set(list.map((e) => String(e).trim().toLowerCase())),
        ].filter((e) => e.includes("@"));
        setEmailListState(unique);
        setPreviewOpen(true);
        localStorage.setItem("vrf_email_list", JSON.stringify(unique));
        localStorage.setItem("vrf_filename", f.name);
        localStorage.setItem("vrf_filesize", String(f.size));
      } catch (e) {
        console.error("Failed to read file:", e);
        setFileError("❌ Could not read that file.");
      }
    }
  }, []);

  useEffect(() => {
    // restore pending request
    const savedReq = localStorage.getItem("vrf_request_id");
    if (savedReq) {
      setRequestId(savedReq);
      setVerifying(true);
      pollUntilComplete(savedReq);
    }

    // restore staged file/emails (user selected a file earlier)
    const cachedList = localStorage.getItem("vrf_email_list");
    const cachedName = localStorage.getItem("vrf_filename");
    const cachedSize = localStorage.getItem("vrf_filesize");
    if (cachedList) {
      try {
        const arr = JSON.parse(cachedList);
        setEmailListState(arr);
        setStoredFileMeta(
          cachedName
            ? { name: cachedName, size: Number(cachedSize || 0) }
            : null
        );
      } catch {}
    }
  }, []);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    noClick: true,
    noKeyboard: true,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
    },
    maxFiles: 1,
    maxSize: 10485760,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
    // 🚨 NEW: handle oversized files

    onDropRejected: (fileRejections) => {
      const err = fileRejections[0]?.errors[0];
      if (err?.code === "file-too-large") {
        setFileError("❌ File is too large. Maximum allowed size is 10MB.");
      } else if (err?.code === "file-invalid-type") {
        setFileError(
          "❌ Invalid file type. Only CSV and Excel files are allowed."
        );
      } else {
        setFileError("❌ File not accepted.");
      }
    },
  });

  const removeFile = () => {
    setFile(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-3 sm:py-12 sm:px-6 lg:px-8">
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setModalIsOpen(false)}
        style={customStyles}
        contentLabel="Verification Result"
      >
        {currentResult && (
          <div className="p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-gray-800">
                Verification Result
              </h2>
              <button
                onClick={() => setModalIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-1">Email Address</p>
              <p className="font-medium text-gray-800 truncate">
                {currentResult.email}
              </p>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-1">Status</p>
              <div className="flex items-center">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    currentResult.status === "valid"
                      ? "bg-green-100 text-green-800"
                      : currentResult.status === "risky"
                      ? "bg-yellow-100 text-yellow-800"
                      : currentResult.status === "pending"
                      ? "bg-gray-200 text-gray-600"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {currentResult.status === "valid" ? (
                    <FiCheck className="mr-1.5 h-4 w-4" />
                  ) : currentResult.status === "pending" ? (
                    <FiClock className="mr-1.5 h-4 w-4" />
                  ) : (
                    <FiAlertCircle className="mr-1.5 h-4 w-4" />
                  )}
                  {currentResult.status}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-1">Details</p>
              <p className="text-gray-700">{currentResult.reason}</p>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-1">Score</p>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full ${
                    currentResult.score > 70
                      ? "bg-green-500"
                      : currentResult.score > 30
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                  style={{ width: `${currentResult.score}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {currentResult.score}/100
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setModalIsOpen(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={previewOpen}
        onRequestClose={() => {
          setPreviewOpen(false);
          setBulkError("");
        }}
        style={customStyles}
        contentLabel="Email List Preview"
        ariaHideApp={false}
      >
        <div className="relative bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="relative p-6 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  File Preview Ready
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Review detected emails before verification
                </p>
              </div>
              <button
                onClick={() => {
                  setPreviewOpen(false);
                  setBulkError("");
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-all duration-200 group"
              >
                <FiX className="h-5 w-5 text-gray-500 group-hover:text-gray-700" />
              </button>
            </div>

            {/* Progress indicator */}
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Email Detection Complete</span>
                <span className="text-green-600 font-medium">100%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-gradient-to-r from-green-400 to-blue-500 h-2 rounded-full w-full"></div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                <div className="text-2xl font-bold text-blue-700">
                  {emailCount}
                </div>
                <div className="text-xs text-blue-600 font-medium">
                  Total Emails
                </div>
              </div>
              <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-100">
                <div className="text-2xl font-bold text-indigo-700">
                  {emailCount}
                </div>
                <div className="text-xs text-indigo-600 font-medium">
                  Credits Required
                </div>
              </div>
            </div>

            {/* Email Preview */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold text-gray-700">
                  Email Preview
                </h3>
                <span className="text-xs text-gray-500">
                  Showing first 10 of {emailCount}
                </span>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                <div className="max-h-48 overflow-y-auto custom-scrollbar-light">
                  {emailListState.slice(0, 10).map((em, idx) => (
                    <div
                      key={idx}
                      className="flex items-center px-4 py-3 border-b border-gray-100 last:border-b-0 hover:bg-white transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-100 to-indigo-100 flex items-center justify-center mr-3 border border-blue-200">
                        <span className="text-xs text-blue-600 font-medium">
                          {idx + 1}
                        </span>
                      </div>
                      <span className="text-gray-800 font-mono text-sm truncate">
                        {em}
                      </span>
                    </div>
                  ))}
                  {emailCount > 10 && (
                    <div className="px-4 py-3 text-center bg-white border-t border-gray-100">
                      <span className="text-gray-500 text-sm">
                        ... and {emailCount - 10} more emails
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Info Panel */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start">
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center border border-blue-300">
                    <svg
                      className="w-3 h-3 text-blue-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-blue-700">
                    Verification will cost{" "}
                    <span className="font-semibold">
                      {emailCount} credit(s)
                    </span>
                    . This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>

            {bulkError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-red-500 flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01M21 12A9 9 0 113 12a9 9 0 0118 0z"
                  />
                </svg>
                <span>{bulkError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setPreviewOpen(false);
                  setBulkError("");
                }}
                className="px-6 py-3 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium transition-all duration-200 border border-gray-300 hover:border-gray-400"
              >
                Cancel
              </button>
              <button
                disabled={oversize}
                onClick={() => {
                  if (!oversize) {
                    setPreviewOpen(false);
                    handleBulkVerify();
                  }
                }}
                className={`px-6 py-3 rounded-lg font-medium flex items-center gap-2 ${
                  oversize
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-blue-500/25 transition-all duration-200 transform hover:scale-105"
                }`}
              >
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {oversize ? "Not Enough Credits" : "Verify All Emails"}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="p-8">
          <div className="text-center mb-10">
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              Email Verifier
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto"
            >
              Verify email addresses instantly with our powerful verification
              tool
            </motion.p>
            <p className="text-sm text-blue-600 mt-2">
              Remaining Credits: {isLoading ? "..." : credits.remaining}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-8 mb-10">
            {/* Single Email Verification */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100"
            >
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Single Email Verification
              </h2>
              <div className="flex flex-col sm:flex-row gap-4">
                <input
                  type="email"
                  className="w-full border border-gray-300 bg-white text-gray-900 rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                  placeholder="Enter email address to verify"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  onClick={() => verifySingleEmail(email)}
                  disabled={
                    loading ||
                    !email.trim() ||
                    (credits?.remaining ?? credits ?? 0) <= 0
                  }
                  className={`w-full sm:w-auto px-6 py-4 rounded-lg font-medium text-lg shadow-md hover:shadow-xl ${
                    loading ||
                    !email.trim() ||
                    (credits?.remaining ?? credits ?? 0) <= 0
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:ring-2 hover:ring-indigo/80 hover:ring-offset-2 hover:ring-offset-blue-100"
                  } text-white transition-all duration-300`}
                >
                  {loading && !verifying ? (
                    <span className="flex items-center justify-center">
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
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
                      Verifying...
                    </span>
                  ) : (
                    "Verify Email"
                  )}
                </button>
              </div>
              <p className="mt-3 text-sm text-gray-500">
                Verification costs 1 credit per email.
              </p>
            </motion.div>

            {/* Bulk Verification */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100"
            >
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Bulk Email Verification
              </h2>

              <motion.div
                onDragEnter={() => setDragActive(true)}
                onDragLeave={() => setDragActive(false)}
                onDragOver={() => setDragActive(true)}
                className="relative"
                whileHover={{ scale: 1.01 }}
              >
                <input
                  {...getInputProps()}
                  ref={fileInputRef}
                  className="hidden"
                />

                {/* Animated gradient border wrapper */}
                <div
                  {...getRootProps()}
                  className="relative rounded-xl p-[2px]"
                >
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
                        <FiUpload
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
                        {file
                          ? file.name
                          : "Drag & drop your CSV/Excel file here"}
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
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }}
                            className="relative px-6 py-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition"
                          >
                            Select File
                          </button>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cancel button when file is selected */}
                <AnimatePresence>
                  {" "}
                  {file && (
                    <motion.button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setStoredFileMeta(null);
                        setEmailListState([]);
                        localStorage.removeItem("vrf_email_list");
                        localStorage.removeItem("vrf_filename");
                        localStorage.removeItem("vrf_filesize");
                      }}
                      className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white shadow-lg hover:bg-gray-50"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {" "}
                      <FiX className="w-5 h-5 text-gray-500" />{" "}
                    </motion.button>
                  )}{" "}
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

              {/* {(file || storedFileMeta) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 bg-white p-3 rounded-lg border border-gray-200 flex flex-col sm:flex-row gap-3 sm:gap-0 sm:items-center sm:justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <FiFile className="h-5 w-5 text-blue-500" />
                    <div>
                      <p className="text-gray-700 font-medium">
                        {file?.name || storedFileMeta?.name}
                      </p>
                      {file?.size || storedFileMeta?.size ? (
                        <p className="text-xs text-gray-500">
                          {(
                            ((file?.size ?? storedFileMeta?.size) || 0) /
                            1024 /
                            1024
                          ).toFixed(2)}{" "}
                          MB
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      setStoredFileMeta(null);
                      setEmailListState([]);
                      localStorage.removeItem("vrf_email_list");
                      localStorage.removeItem("vrf_filename");
                      localStorage.removeItem("vrf_filesize");
                    }}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <FiX className="h-5 w-5" />
                  </button>
                </motion.div>
              )} */}
              {fileError && (
                <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-red-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01M21 12A9 9 0 113 12a9 9 0 0118 0z"
                    />
                  </svg>
                  <span className="text-sm font-medium text-red-600">
                    {fileError}
                  </span>
                </div>
              )}

              {(file ||
                (emailListState?.length ?? 0) > 0 ||
                storedFileMeta) && (
                <div className="mt-4 text-center">
                  {/* Error message OUTSIDE the button */}
                  {oversize && (
                    <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                      <FiAlertCircle className="h-5 w-5 text-red-500" />
                      <span>
                        You only have{" "}
                        <span className="font-semibold">
                          {availableCredits}
                        </span>{" "}
                        credits, but the file contains{" "}
                        <span className="font-semibold">{emailCount}</span>{" "}
                        emails.
                      </span>
                    </div>
                  )}

                  <button
                    onClick={() => setPreviewOpen(true)}
                    disabled={loading || availableCredits <= 0 || oversize}
                    className={`w-full sm:w-auto px-6 py-3 rounded-lg font-medium shadow-md hover:shadow-xl ${
                      loading || availableCredits <= 0 || oversize
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    } text-white transition-all duration-300`}
                  >
                    {loading && !verifying ? (
                      <span className="flex items-center justify-center">
                        {/* spinner here */}
                        Verifying...
                      </span>
                    ) : (
                      "Verify All Emails"
                    )}
                  </button>
                  {verifying && progress && (
                    <div className="mt-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-2">
                        <span>
                          Progress: {progress.verified} of {progress.total}
                        </span>
                        <span className="font-medium text-blue-600">
                          {Math.round(
                            (progress.verified / progress.total) * 100
                          )}
                          %
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-300"
                          style={{
                            width: `${
                              (progress.verified / progress.total) * 100
                            }%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  )}
                  <p className="mt-2 text-xs sm:text-sm text-gray-500">
                    Verification costs 1 credit per email. Max 10,000 emails per
                    batch.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
          {summary && (
            <motion.div
              layout
              className="mb-10 bg-white rounded-xl shadow-sm border border-gray-200 p-6"
            >
              {/* Header */}
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-xl font-semibold text-gray-800">
                  Bulk Verification Summary
                </h3>
                <button
                  onClick={() => setShowDetails((s) => !s)}
                  className="text-blue-600 hover:text-blue-800 flex items-center text-sm"
                >
                  {showDetails ? (
                    <>
                      <FiChevronUp className="mr-1" /> Hide details
                    </>
                  ) : (
                    <>
                      <FiChevronDown className="mr-1" /> Show details
                    </>
                  )}
                </button>
              </div>

              {/* Collapsible body */}
              <AnimatePresence initial={false}>
                {showDetails && (
                  <motion.div
                    key="summary-body"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: "tween", duration: 0.28 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 flex flex-col md:flex-row gap-6 items-center justify-center">
                      {/* Pie Chart - Left (Futuristic) */}
                      <div className="relative w-full md:w-3/5 h-56 sm:h-64 md:h-72">
                        {/* Rotating halo around the donut */}
                        <motion.div
                          aria-hidden
                          className="pointer-events-none absolute inset-0"
                          animate={{ rotate: 360 }}
                          transition={{
                            repeat: Infinity,
                            ease: "linear",
                            duration: 12,
                          }}
                          style={{
                            maskImage:
                              "radial-gradient(circle at center, black 60%, transparent 62%)",
                            WebkitMaskImage:
                              "radial-gradient(circle at center, black 60%, transparent 62%)",
                            background:
                              "conic-gradient(from 0deg, rgba(59,130,246,0.0), rgba(99,102,241,0.25), rgba(59,130,246,0.0))",
                            filter: "blur(6px)",
                            borderRadius: 9999,
                          }}
                        />

                        {/* Main container with subtle tilt on hover */}
                        <motion.div
                          className="relative h-full rounded-xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-white/40"
                          initial={{ opacity: 0, y: 10, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          whileHover={{ rotateX: 2, rotateY: -2 }}
                          transition={{
                            type: "spring",
                            stiffness: 180,
                            damping: 16,
                          }}
                        >
                          <CenterStat value={validPct} />

                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              {/* SVG defs: gradients + glow + soft shadow */}
                              <defs>
                                {SLICE_GRADS.map((g) => (
                                  <linearGradient
                                    id={g.id}
                                    key={g.id}
                                    x1="0"
                                    y1="0"
                                    x2="1"
                                    y2="1"
                                  >
                                    <stop offset="0%" stopColor={g.from} />
                                    <stop offset="100%" stopColor={g.to} />
                                  </linearGradient>
                                ))}
                                <filter id="glow">
                                  <feGaussianBlur
                                    stdDeviation="3.5"
                                    result="coloredBlur"
                                  />
                                  <feMerge>
                                    <feMergeNode in="coloredBlur" />
                                    <feMergeNode in="SourceGraphic" />
                                  </feMerge>
                                </filter>
                                <filter
                                  id="softShadow"
                                  x="-50%"
                                  y="-50%"
                                  width="200%"
                                  height="200%"
                                >
                                  <feDropShadow
                                    dx="0"
                                    dy="2"
                                    stdDeviation="2"
                                    floodColor="rgba(0,0,0,0.2)"
                                  />
                                </filter>
                              </defs>

                              <Pie
                                data={pieData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={88}
                                paddingAngle={2}
                                cornerRadius={8}
                                isAnimationActive
                                animationBegin={100}
                                animationDuration={900}
                                animationEasing="ease-out"
                                // Hover effects:
                                activeShape={ActiveShape}
                                activeIndex={activeIndex}
                                onMouseEnter={(_, idx) => setActiveIndex(idx)}
                                onMouseLeave={() => setActiveIndex(-1)}
                                labelLine={false}
                                label={({ name, percent, value }) =>
                                  value > 0
                                    ? `${name} ${(percent * 100).toFixed(0)}%`
                                    : null
                                }
                                style={{ filter: "url(#softShadow)" }}
                              >
                                {pieData.map((entry, index) => {
                                  // Map order: 0=Valid, 1=Invalid, 2=Risky (adjust if your order differs)
                                  const gradMap = [
                                    "url(#grad-valid)",
                                    "url(#grad-invalid)",
                                    "url(#grad-risky)",
                                  ];
                                  return (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={gradMap[index % gradMap.length]}
                                      // subtle scale on hover via CSS transform origin trick
                                      className="transition-transform duration-200 [transform-box:fill-box] [transform-origin:center]"
                                    />
                                  );
                                })}
                              </Pie>

                              {/* Glass tooltip */}
                              <Tooltip
                                content={({ active, payload, label }) => {
                                  if (!active || !payload?.length) return null;
                                  const item = payload[0];
                                  return (
                                    <div className="px-3 py-2 rounded-lg bg-white/85 text-xs sm:text-sm backdrop-blur border border-white/60 shadow">
                                      <div className="text-xs text-gray-500">
                                        {label}
                                      </div>
                                      <div className="text-sm font-semibold text-gray-800">
                                        {item.name}: {item.value} (
                                        {(
                                          (item?.payload?.percent || 0) * 100
                                        ).toFixed(1)}
                                        %)
                                      </div>
                                    </div>
                                  );
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>

                          {/* Subtle pulsing inner ring */}
                          <motion.div
                            aria-hidden
                            className="absolute inset-0"
                            initial={{ opacity: 0.4, scale: 0.95 }}
                            animate={{
                              opacity: [0.35, 0.55, 0.35],
                              scale: [0.96, 1.02, 0.96],
                            }}
                            transition={{ duration: 2.6, repeat: Infinity }}
                            style={{
                              maskImage:
                                "radial-gradient(circle at center, transparent 47px, black 49px, black 60px, transparent 63px)",
                              WebkitMaskImage:
                                "radial-gradient(circle at center, transparent 47px, black 49px, black 60px, transparent 63px)",
                              background:
                                "radial-gradient(circle at center, rgba(59,130,246,0.35), transparent 60%)",
                            }}
                          />
                        </motion.div>
                      </div>

                      {/* Numerical Details - Right (Futuristic) */}
                      <div className="w-full md:w-auto min-w-[240px]">
                        {/* Total card */}
                        <motion.div
                          whileHover={{ y: -2, scale: 1.01 }}
                          transition={{
                            type: "spring",
                            stiffness: 220,
                            damping: 16,
                          }}
                          className="relative overflow-hidden p-3 rounded-lg bg-gray-50 mb-3 text-sm sm:text-base"
                        >
                          <div
                            className="pointer-events-none absolute -inset-8 rounded-xl blur-xl opacity-60 bg-gradient-to-tr from-slate-300/40 to-slate-500/40"
                            aria-hidden
                          />
                          <div className="relative flex items-center justify-between">
                            <div className="flex items-center">
                              <div className="w-3 h-3 bg-gray-400 rounded-full mr-2" />
                              <div className="flex items-center gap-1 text-gray-700">
                                <Hash size={16} className="opacity-80" />
                                <span className="font-medium">Total</span>
                              </div>
                            </div>
                            <span className="font-semibold text-gray-900">
                              <CountUp to={summary.total} />
                            </span>
                          </div>
                        </motion.div>

                        {/* Valid / Invalid / Risky pills */}
                        <div className="grid gap-3 text-sm sm:text-base">
                          <StatPill
                            icon={CheckCircle2}
                            label="Valid"
                            value={summary.valid}
                            percent={
                              (summary.valid / Math.max(summary.total, 1)) * 100
                            }
                            tone="green"
                          />
                          <StatPill
                            icon={XCircle}
                            label="Invalid"
                            value={summary.invalid}
                            percent={
                              (summary.invalid / Math.max(summary.total, 1)) *
                              100
                            }
                            tone="red"
                          />
                          <StatPill
                            icon={AlertTriangle}
                            label="Risky"
                            value={summary.risky}
                            percent={
                              (summary.risky / Math.max(summary.total, 1)) * 100
                            }
                            tone="amber"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Centered animated download button */}
                    <div className="mt-8 flex justify-center">
                      {requestId ? (
                        <a
                          href={`/api/verifier/job/${requestId}/export.csv`}
                          target="_blank"
                          rel="noopener"
                          className="relative overflow-hidden px-5 py-3 rounded-lg font-medium text-white bg-gradient-to-r from-blue-500 to-indigo-900 shadow-lg hover:shadow-xl inline-flex items-center justify-center"
                        >
                          <span className="relative z-10">
                            Download Full Results (CSV)
                          </span>
                        </a>
                      ) : (
                        <span className="text-xs sm:text-sm text-gray-500">
                          Results loaded from cache. Export will appear for jobs
                          started here.
                        </span>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
          {/* History Section */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-800">
                Verification History
              </h3>
            </div>

            {history.length > 0 ? (
              <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full bg-white">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">
                          Filename
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">
                          Time
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">
                          Results
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {history.map((item, index) => (
                        <motion.tr
                          key={index}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: index * 0.02 }}
                          className="hover:bg-gray-50"
                        >
                          <td className="px-4 py-3 max-w-xs truncate text-gray-900">
                            {item.file_name}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {new Date(item.uploaded_at).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-900 rounded">
                                Total: {item.total}
                              </span>
                              <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">
                                Valid: {item.valid}
                              </span>
                              <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">
                                Invalid: {item.invalid}
                              </span>
                              <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded">
                                Risky: {item.risky}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              className="text-blue-600 hover:text-blue-900 text-sm"
                              onClick={() => {
                                setSummary({
                                  total: item.total,
                                  valid: item.valid,
                                  invalid: item.invalid,
                                  risky: item.risky,
                                });
                                setShowDetails(true);
                              }}
                            >
                              View
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-8 bg-gray-50 rounded-xl border border-gray-200 text-center"
              >
                <FiClock className="mx-auto h-12 w-12 text-gray-400" />
                <h4 className="mt-3 text-lg font-medium text-gray-900">
                  No verification history
                </h4>
                <p className="mt-1 text-gray-500">
                  Your verification results will appear here
                </p>
              </motion.div>
            )}

            <p className="mt-3 text-sm text-gray-500">
              Verification history is automatically cleared after 90 days
            </p>
          </motion.div>
        </div>
      </motion.div>
      {/* Footer */}
      <motion.div
        className="mt-12 text-center text-gray-500 text-xs sm:text-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <p>
          Professional Email Verifier is part of the EndBounce suite of email
          tools
        </p>
        <p className="mt-1">
          © {new Date().getFullYear()} EndBounce. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
