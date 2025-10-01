import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  FiMessageSquare,
  FiSend,
  FiArrowLeft,
  FiFile,
  FiRefreshCw,
  FiChevronDown,
  FiUser,
  FiMail,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiSearch,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { Tooltip } from "react-tooltip";
import anime from "animejs";

const SuperadminTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyFile, setReplyFile] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(
        "https://bouncelessemail.com/api/superadmin/tickets",
        { withCredentials: true }
      );
      setTickets(res.data);
      animateTickets();
    } catch (err) {
      console.error("Error fetching tickets", err);
    } finally {
      setIsLoading(false);
    }
  };

  const animateTickets = () => {
    anime({
      targets: ".ticket-card",
      translateY: [20, 0],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 600,
      easing: "easeOutExpo",
    });
  };

  const openTicket = async (ticketId) => {
    try {
      const res = await axios.get(
        `https://bouncelessemail.com/api/superadmin/tickets/${ticketId}/messages`,
        { withCredentials: true }
      );
      setSelectedTicket(ticketId);
      setMessages(res.data);
    } catch (err) {
      console.error("Error fetching messages", err);
    }
  };

  const sendReply = async () => {
    if (!replyMessage.trim()) return;

    const formData = new FormData();
    formData.append("message", replyMessage);
    if (replyFile) formData.append("file", replyFile);

    try {
      await axios.post(
        `https://bouncelessemail.com/api/superadmin/tickets/${selectedTicket}/reply`,
        formData,
        {
          withCredentials: true,
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      setReplyMessage("");
      setReplyFile(null);
      openTicket(selectedTicket);
    } catch (err) {
      console.error("Reply failed", err);
      alert("Failed to send reply. Please try again.");
    }
  };

  const updateStatus = async (newStatus) => {
    setStatusUpdating(true);
    try {
      await axios.patch(
        `https://bouncelessemail.com/api/superadmin/tickets/${selectedTicket}/status`,
        { status: newStatus },
        {
          withCredentials: true,
        }
      );
      fetchTickets();
    } catch (err) {
      console.error("Failed to update status", err);
    } finally {
      setStatusUpdating(false);
    }
  };

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${ticket.first_name} ${ticket.last_name}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      ticket.userEmail.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === "all" ||
      ticket.status.toLowerCase() === filterStatus.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "open":
        return "bg-blue-100 text-blue-800";
      case "processing":
        return "bg-yellow-100 text-yellow-800";
      case "closed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status.toLowerCase()) {
      case "open":
        return <FiAlertCircle className="text-blue-600" />;
      case "processing":
        return <FiClock className="text-yellow-600" />;
      case "closed":
        return <FiCheckCircle className="text-green-600" />;
      default:
        return <FiMessageSquare className="text-gray-600" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div className="flex items-center gap-4">
            <br></br>
            <br></br>
            <br></br>
            <br></br>
            <br></br>
            <br></br>
            <div className="p-3 bg-indigo-100 rounded-lg">
              <FiMessageSquare className="text-indigo-600 text-2xl" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">
                Support Tickets
              </h1>
              <p className="text-gray-500">
                Manage and respond to user support requests
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <motion.button
              onClick={fetchTickets}
              className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-100 transition-colors shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FiRefreshCw className={`${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Overview */}
        {!selectedTicket && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              icon={<FiMessageSquare className="text-indigo-600" />}
              title="Total Tickets"
              value={tickets.length}
            />
            <StatCard
              icon={<FiAlertCircle className="text-blue-600" />}
              title="Open"
              value={tickets.filter((t) => t.status === "Open").length}
            />
            <StatCard
              icon={<FiClock className="text-yellow-600" />}
              title="Processing"
              value={tickets.filter((t) => t.status === "Processing").length}
            />
            <StatCard
              icon={<FiCheckCircle className="text-green-600" />}
              title="Closed"
              value={tickets.filter((t) => t.status === "Closed").length}
            />
          </div>
        )}

        {!selectedTicket ? (
          <>
            {/* Filters */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Search
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by subject, name or email..."
                      className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <FiSearch className="absolute left-3 top-2.5 text-gray-400" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">All Tickets</option>
                    <option value="open">Open</option>
                    <option value="processing">Processing</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Tickets List */}
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-md overflow-hidden">
                {filteredTickets.length === 0 ? (
                  <div className="px-6 py-8 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                      <FiMessageSquare className="h-16 w-16 text-gray-400" />
                      <p className="mt-2 text-lg font-medium">
                        No tickets found
                      </p>
                      <p className="text-sm">Try adjusting your filters</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                    {filteredTickets.map((ticket) => (
                      <motion.div
                        key={ticket.id}
                        className="ticket-card border border-gray-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer hover:border-indigo-200"
                        onClick={() => openTicket(ticket.id)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-800 line-clamp-2">
                              {ticket.subject}
                            </h3>
                            <div className="flex items-center mt-2 text-sm text-gray-500">
                              <FiUser className="mr-1" />
                              <span>
                                {ticket.first_name} {ticket.last_name}
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <FiMail className="mr-1" />
                              <span className="truncate">
                                {ticket.userEmail}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                                ticket.status
                              )}`}
                            >
                              {ticket.status}
                            </span>
                            <span className="text-xs text-gray-400 mt-2">
                              {new Date(ticket.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-xl shadow-md overflow-hidden"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="flex items-center gap-2 px-4 py-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                >
                  <FiArrowLeft /> Back to Tickets
                </button>

                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-gray-700">
                    Status:
                  </label>
                  <select
                    className="border px-3 py-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    disabled={statusUpdating}
                    onChange={(e) => updateStatus(e.target.value)}
                    defaultValue={
                      tickets.find((t) => t.id === selectedTicket)?.status
                    }
                  >
                    <option value="Open">Open</option>
                    <option value="Processing">Processing</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-xl font-semibold text-gray-800">
                  {tickets.find((t) => t.id === selectedTicket)?.subject}
                </h3>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                  <div className="flex items-center">
                    <FiUser className="mr-1" />
                    <span>
                      {tickets.find((t) => t.id === selectedTicket)?.userName}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <FiMail className="mr-1" />
                    <span>
                      {tickets.find((t) => t.id === selectedTicket)?.userEmail}
                    </span>
                  </div>
                  <div className="flex items-center">
                    {getStatusIcon(
                      tickets.find((t) => t.id === selectedTicket)?.status
                    )}
                    <span className="ml-1">
                      {tickets.find((t) => t.id === selectedTicket)?.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="space-y-4 mb-8">
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-lg shadow-sm ${
                      msg.sender?.includes("support@endbounce.com")
                        ? "bg-indigo-50 border-l-4 border-indigo-500"
                        : "bg-gray-50 border-l-4 border-gray-300"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        {msg.sender}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(msg.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-gray-800 whitespace-pre-wrap">
                      {msg.body}
                    </p>
                    {msg.attachment && (
                      <a
                        href={`https://bouncelessemail.com${msg.attachment.url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 mt-3 px-3 py-1 bg-white rounded-lg border text-sm text-indigo-600 hover:bg-indigo-50 transition-colors"
                      >
                        <FiFile size={14} /> {msg.attachment.name}
                      </a>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Reply Box */}
              <div className="border-t pt-6">
                <h4 className="text-lg font-medium text-gray-800 mb-4">
                  Reply to Ticket
                </h4>
                <textarea
                  rows={4}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 mb-3"
                  placeholder="Type your reply..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                ></textarea>
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                  <div className="flex items-center">
                    <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                      <FiFile />
                      <span>Attach File</span>
                      <input
                        type="file"
                        onChange={(e) => setReplyFile(e.target.files[0])}
                        className="hidden"
                      />
                    </label>
                    {replyFile && (
                      <span className="ml-3 text-sm text-gray-600 truncate max-w-xs">
                        {replyFile.name}
                      </span>
                    )}
                  </div>
                  <motion.button
                    onClick={sendReply}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-md transition-colors"
                  >
                    <FiSend /> Send Reply
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
      <Tooltip id="ticket-tooltip" />
    </motion.div>
  );
};

const StatCard = ({ icon, title, value, unit, trend }) => (
  <motion.div
    className="stat-card bg-white rounded-xl shadow-md p-6"
    whileHover={{ y: -5 }}
  >
    <div className="flex items-center gap-4">
      <div
        className="p-3 bg-opacity-20 rounded-full"
        style={{
          backgroundColor: icon.props.className.includes("indigo")
            ? "rgba(99, 102, 241, 0.1)"
            : icon.props.className.includes("blue")
            ? "rgba(59, 130, 246, 0.1)"
            : icon.props.className.includes("yellow")
            ? "rgba(234, 179, 8, 0.1)"
            : icon.props.className.includes("green")
            ? "rgba(16, 185, 129, 0.1)"
            : "rgba(156, 163, 175, 0.1)",
        }}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <div className="flex items-baseline gap-2">
          <p className="text-2xl font-bold text-gray-800">{value}</p>
          {unit && <span className="text-sm text-gray-500">{unit}</span>}
          {trend && (
            <span
              className={`ml-2 text-sm ${
                trend === "up" ? "text-green-600" : "text-red-600"
              }`}
            >
              {trend === "up" ? "↑" : "↓"}
            </span>
          )}
        </div>
      </div>
    </div>
  </motion.div>
);

export default SuperadminTickets;
