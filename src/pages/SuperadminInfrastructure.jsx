import React, { useEffect, useState } from 'react';
import API from '@/utils/api';
import { motion, AnimatePresence } from 'framer-motion';
import { FiServer, FiPlus, FiZap, FiAlertTriangle, FiClock, FiTrendingUp, FiRefreshCw, FiHardDrive, FiCpu, FiActivity, FiSearch } from 'react-icons/fi';
import { Tooltip } from 'react-tooltip';
import anime from 'animejs';

const SuperadminInfrastructure = () => {
  const [servers, setServers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ server_name: '', domain: '', ips: ['', '', ''] });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    setIsLoading(true);
    try {
      const res = await API.get('/superadmin/infrastructure-usage');
      setServers(res.data);
      animateServers();
    } catch (err) {
      console.error('Failed to fetch servers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const animateServers = () => {
    anime({
      targets: '.server-row',
      translateY: [20, 0],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 600,
      easing: 'easeOutExpo'
    });

    anime({
      targets: '.stat-card',
      scale: [0.9, 1],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 800,
      easing: 'easeOutElastic'
    });
  };

  const handleInput = (index, value) => {
    const updatedIps = [...form.ips];
    updatedIps[index] = value;
    setForm({ ...form, ips: updatedIps });
  };

  const handleAddServer = async () => {
    try {
      await API.post('/superadmin/infrastructure-usage/add', form);
      fetchServers();
      setShowModal(false);
      setForm({ server_name: '', domain: '', ips: ['', '', ''] });
    } catch (err) {
      alert('Failed to add server. Ensure 3 valid IPs are entered.');
    }
  };

  const filteredServers = servers.filter(server => {
    const matchesSearch = 
      server.server_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.ip.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'blacklisted' && server.is_blacklisted) ||
      (filterStatus === 'healthy' && !server.is_blacklisted && server.current_load_percent < 80);
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (server) => {
    if (server.is_blacklisted) return 'bg-red-100 text-red-800';
    if (server.current_load_percent > 80) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  const getStatusText = (server) => {
    if (server.is_blacklisted) return 'Blacklisted';
    if (server.current_load_percent > 80) return 'High Load';
    return 'Healthy';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <br></br>
        <br></br>
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-100 rounded-lg">
              <FiServer className="text-indigo-600 text-2xl" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Infrastructure Monitoring</h1>
              <p className="text-gray-500">Track your verification servers in real-time</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <motion.button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FiPlus /> Add Server
            </motion.button>
            <motion.button 
              onClick={fetchServers}
              className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-100 transition-colors shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FiRefreshCw className={`${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            icon={<FiServer className="text-indigo-600" />} 
            title="Total Servers" 
            value={servers.length} 
            trend={servers.length > 0 ? 'up' : null}
          />
          <StatCard 
            icon={<FiZap className="text-yellow-600" />} 
            title="Avg Reputation" 
            value={servers.length > 0 ? Math.round(servers.reduce((acc, s) => acc + s.reputation_score, 0) / servers.length) : 0}
            unit="score"
          />
          <StatCard 
            icon={<FiAlertTriangle className="text-red-600" />} 
            title="Blacklisted" 
            value={servers.filter(s => s.is_blacklisted).length}
            trend={servers.filter(s => s.is_blacklisted).length > 0 ? 'up' : 'down'}
          />
          <StatCard 
            icon={<FiClock className="text-blue-600" />} 
            title="Avg Response" 
            value={servers.length > 0 ? Math.round(servers.reduce((a, s) => a + s.avg_response_time_ms, 0) / servers.length) : 0}
            unit="ms"
          />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by server, domain or IP..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <FiSearch className="absolute left-3 top-2.5 text-gray-400" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Servers</option>
                <option value="healthy">Healthy</option>
                <option value="blacklisted">Blacklisted</option>
              </select>
            </div>
          </div>
        </div>

        {/* Servers Table */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Server</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Load</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Latency</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Used</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredServers.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                        <div className="flex flex-col items-center justify-center">
                          <FiServer className="h-16 w-16 text-gray-400" />
                          <p className="mt-2 text-lg font-medium">No servers found</p>
                          <p className="text-sm">Try adjusting your filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredServers.map((srv, idx) => (
                      <motion.tr 
                        key={idx}
                        className="server-row hover:bg-gray-50 transition-colors"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                              <FiServer className="text-indigo-600" />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{srv.server_name}</div>
                              <div className="text-sm text-gray-500">{srv.domain}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {srv.ip}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(srv)}`}>
                            {getStatusText(srv)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-1.5">
                              <div 
                                className={`h-1.5 rounded-full ${
                                  srv.current_load_percent > 80 ? 'bg-red-500' : 
                                  srv.current_load_percent > 60 ? 'bg-yellow-500' : 'bg-green-500'
                                }`}
                                style={{ width: `${Math.min(srv.current_load_percent, 100)}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-700">{srv.current_load_percent}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {srv.avg_response_time_ms} ms
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {srv.last_used ? new Date(srv.last_used).toLocaleString() : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button className="text-indigo-600 hover:text-indigo-900">Details</button>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Server Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
                <h2 className="text-xl font-semibold">Add New Server</h2>
                <p className="text-blue-100">Enter server details below</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Server Name</label>
                  <input
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g. Verification Server #1"
                    value={form.server_name}
                    onChange={(e) => setForm({ ...form, server_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Domain</label>
                  <input
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g. server1.EndBounce.com"
                    value={form.domain}
                    onChange={(e) => setForm({ ...form, domain: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">IP Addresses (3 required)</label>
                  <div className="space-y-2">
                    {[0, 1, 2].map((i) => (
                      <input
                        key={i}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder={`IP Address ${i + 1}`}
                        value={form.ips[i]}
                        onChange={(e) => handleInput(i, e.target.value)}
                      />
                    ))}
                  </div>
                </div>
                <div className="pt-4 flex justify-end gap-3">
                  <button 
                    onClick={() => setShowModal(false)} 
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleAddServer} 
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-md"
                  >
                    Add Server
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Tooltip id="server-tooltip" place="top" effect="solid" />
    </motion.div>
  );
};

const StatCard = ({ icon, title, value, unit, trend }) => (
  <motion.div 
    className="stat-card bg-white rounded-xl shadow-md p-6"
    whileHover={{ y: -5 }}
  >
    <div className="flex items-center gap-4">
      <div className="p-3 bg-opacity-20 rounded-full" style={{ 
        backgroundColor: icon.props.className.includes('indigo') ? 'rgba(99, 102, 241, 0.1)' :
                         icon.props.className.includes('yellow') ? 'rgba(234, 179, 8, 0.1)' :
                         icon.props.className.includes('red') ? 'rgba(239, 68, 68, 0.1)' :
                         'rgba(59, 130, 246, 0.1)'
      }}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <div className="flex items-baseline gap-2">
          <p className="text-2xl font-bold text-gray-800">{value}</p>
          {unit && <span className="text-sm text-gray-500">{unit}</span>}
          {trend && (
            <span className={`ml-2 text-sm ${
              trend === 'up' ? 'text-green-600' : 'text-red-600'
            }`}>
              {trend === 'up' ? '↑' : '↓'}
            </span>
          )}
        </div>
      </div>
    </div>
  </motion.div>
);

export default SuperadminInfrastructure;