import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ShieldCheck, MailSearch, Filter, Zap,
  Settings, Bell, HelpCircle, Download,
  Users, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function Dashboard() {
  const [darkMode, setDarkMode] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Protect access if user not logged in
  if (!user) {
    navigate("/login");
    return null;
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      {/* Floating background elements - enhanced */}

      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full opacity-10"
            style={{
              background: darkMode 
                ? 'linear-gradient(45deg, #6366f1, #4f46e5)'   // Indigo-500 → Indigo-700
                : 'linear-gradient(45deg, #3b82f6, #6366f1)', 
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              width: Math.random() * 300 + 100,
              height: Math.random() * 300 + 100,
            }}
            animate={{
              x: [0, Math.random() * 100 - 50],
              y: [0, Math.random() * 100 - 50],
              opacity: [0.1, 0.2, 0.1],
            }}
            transition={{
              duration: Math.random() * 20 + 20,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto relative z-10">
        {/* Header with user controls */}
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12 flex justify-between items-start"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
              Welcome back  {user.name}!
            </h1>
            <p className={`mt-2 text-lg ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
              Ready to verify some emails?
            </p>
          </div>
          {/* <div className="flex items-center gap-3">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-full transition-all ${darkMode ? 'bg-gray-700 text-yellow-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
            <button className={`p-2 rounded-full transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-100'} shadow-sm`}>
              <Bell className="w-5 h-5" />
            </button>
            <button className={`p-2 rounded-full transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-100'} shadow-sm`}>
              <Settings className="w-5 h-5" />
            </button>
          </div> */}
        </motion.header>

        {/* Main Content - Tools Only */}
        <div className="grid grid-cols-1 gap-8">
          {/* Tools Section - Enhanced */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            <motion.h2 
              className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'} mb-6`}
            >
              Email Verification Tools
            </motion.h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <EnhancedToolCard 
                title="Email Verifier"
                description="Verify single or bulk emails"
                icon={<ShieldCheck size={24} />}
                onClick={() => navigate("/verifier")}
                darkMode={darkMode}
                accent="blue"
              />
              <EnhancedToolCard 
                title="Email Finder"
                description="Find emails by name + domain"
                icon={<MailSearch size={24} />}
                onClick={() => navigate("/finder")}
                darkMode={darkMode}
                accent="purple"
              />
              <EnhancedToolCard 
                title="Email Cleaner"
                description="Upload CSVs for manual cleanup"
                icon={<Filter size={24} />}
                onClick={() => navigate("/cleaner")}
                darkMode={darkMode}
                accent="green"
              />
              {/* <EnhancedToolCard 
                title="Quick Verify"
                description="Instant verification for single emails"
                icon={<Zap size={24} />}
                onClick={() => navigate("/quick-verify")}
                darkMode={darkMode}
                accent="yellow"
              /> */}
            </div>
          </motion.div>

          {/* Help Section - Enhanced */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className={`rounded-2xl p-8 ${darkMode ? 'bg-gray-800/50 backdrop-blur-sm border border-gray-700' : 'bg-white/80 backdrop-blur-sm border border-gray-200'}`}
          >
            <div className="flex flex-col md:flex-row gap-8 items-center">
              <div className={`p-4 rounded-xl ${darkMode ? 'bg-indigo-900/40 text-indigo-300' : 'bg-blue-100 text-blue-600'}`}>
                <HelpCircle size={32} />
              </div>
              <div className="flex-1">
                <h3 className={`text-xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                  Need assistance with our tools?
                </h3>
                <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-6`}>
                  Our comprehensive documentation covers all features and use cases to help you get the most out of our email verification services.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={() => navigate("/help")}
                    className={`px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-all ${
                      darkMode ? 'bg-indigo-900/60 hover:bg-indigo-800 text-indigo-100' : 
                      'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    View Documentation
                  </button>
                  <button 
                    onClick={() => navigate("/help")}
                    className={`px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-all ${
                      darkMode ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                    }`}
                  >
                    Contact Support
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Quick Links - Minimalist */}
          {/* <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className={`rounded-2xl ${darkMode ? 'bg-gray-800/50 backdrop-blur-sm border border-gray-700' : 'bg-white/80 backdrop-blur-sm border border-gray-200'}`}
          >
            <div className="p-6">
              <h3 className={`text-xl font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                Quick Access
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <QuickLink 
                  title="Export Data"
                  icon={<Download size={20} />}
                  onClick={() => navigate("/export")}
                  darkMode={darkMode}
                />
                <QuickLink 
                  title="Team Members"
                  icon={<Users size={20} />}
                  onClick={() => navigate("/team")}
                  darkMode={darkMode}
                />
                <QuickLink 
                  title="Account Settings"
                  icon={<Settings size={20} />}
                  onClick={() => navigate("/settings")}
                  darkMode={darkMode}
                />
              </div>
            </div>
          </motion.div> */}
        </div>
      </div>
    </div>
  );
}

const EnhancedToolCard = ({ title, description, icon, onClick, darkMode, accent = 'blue' }) => {
  const accentColors = {
    blue: { light: 'from-blue-500 to-blue-600', dark: 'from-blue-700 to-blue-800' },
    purple: { light: 'from-purple-500 to-purple-600', dark: 'from-purple-700 to-purple-800' },
    green: { light: 'from-green-500 to-green-600', dark: 'from-green-700 to-green-800' },
    yellow: { light: 'from-yellow-500 to-yellow-600', dark: 'from-yellow-700 to-yellow-800' },
  };

  return (
    <motion.div
      whileHover={{ y: -8 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`group cursor-pointer rounded-2xl overflow-hidden ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}
    >
      <div className={`h-2 bg-gradient-to-r ${darkMode ? accentColors[accent].dark : accentColors[accent].light}`}></div>
      <div className="p-6">
        <div className={`mb-4 p-3 rounded-lg inline-flex ${darkMode ? 'bg-gray-700 text-white' : 'bg-gray-100 text-gray-800'}`}>
          {icon}
        </div>
        <h3 className={`text-xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-800'}`}>{title}</h3>
        <p className={`${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-4`}>{description}</p>
        <div className={`flex items-center text-sm font-medium ${darkMode ? 'text-blue-400' : 'text-blue-600'} group-hover:underline`}>
          Get started
          <ChevronRight size={16} className="ml-1" />
        </div>
      </div>
    </motion.div>
  );
};

const QuickLink = ({ title, icon, onClick, darkMode }) => {
  return (
    <motion.button
      whileHover={{ y: -3 }}
      onClick={onClick}
      className={`p-4 rounded-xl flex items-center gap-3 transition-all ${
        darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'
      }`}
    >
      <div className={`p-2 rounded-lg ${darkMode ? 'bg-gray-600 text-blue-400' : 'bg-white text-blue-600'}`}>
        {icon}
      </div>
      <span className="font-medium">{title}</span>
    </motion.button>
  );
};