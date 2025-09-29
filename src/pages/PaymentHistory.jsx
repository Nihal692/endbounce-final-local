import React, { useEffect, useState } from 'react';
import API from '../utils/api';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';
import { FiCreditCard, FiDownload, FiRefreshCw, FiFileText, FiSearch } from 'react-icons/fi';
import { Tooltip } from 'react-tooltip';
import anime from 'animejs';

const PaymentHistory = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeRange, setTimeRange] = useState('all');
  const [totalSpent, setTotalSpent] = useState(0);
  const [totalCredits, setTotalCredits] = useState(0);

  useEffect(() => {
    if (!user) return;

    const fetchHistory = async () => {
      setIsLoading(true);
      try {
        const res = await API.get(`/payments/history/${user.id}`);
        setHistory(res.data);
        
        // Calculate totals
        const spent = res.data.reduce((sum, payment) => sum + payment.amount, 0);
        const credits = res.data.reduce((sum, payment) => sum + payment.credits, 0);
        setTotalSpent(spent);
        setTotalCredits(credits);
        
        animateTableRows();
      } catch (err) {
        console.error('Failed to fetch payment history', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, [user]);

  const animateTableRows = () => {
    anime({
      targets: '.payment-row',
      translateY: [20, 0],
      opacity: [0, 1],
      duration: 600,
      delay: anime.stagger(50),
      easing: 'easeOutExpo'
    });
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const res = await API.get(`/payments/history/${user.id}`);
      setHistory(res.data);
      
      // Animate refresh
      anime({
        targets: '.refresh-icon',
        rotate: 360,
        duration: 1000,
        easing: 'linear'
      });
    } catch (err) {
      console.error('Failed to refresh history', err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const filteredHistory = history.filter(payment => {
    const matchesSearch = 
      formatCurrency(payment.amount).toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.method.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.credits.toString().includes(searchTerm);
    
    const matchesTimeRange = timeRange === 'all' || 
      (timeRange === 'month' && isThisMonth(new Date(payment.payment_date))) ||
      (timeRange === 'year' && isThisYear(new Date(payment.payment_date)));
    
    return matchesSearch && matchesTimeRange;
  });

  // Helper functions for time filtering
  const isThisMonth = (date) => {
    const today = new Date();
    return date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  };

  const isThisYear = (date) => {
    return date.getFullYear() === new Date().getFullYear();
  };

  const getMethodColor = (method) => {
    switch(method.toLowerCase()) {
      case 'credit card': return 'bg-blue-100 text-blue-800';
      case 'paypal': return 'bg-yellow-100 text-yellow-800';
      case 'upi': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <motion.div
            initial={{ y: -20 }}
            animate={{ y: 0 }}
            className="flex items-center gap-3"
          >
            <div className="p-3 bg-indigo-100 rounded-lg">
              <FiCreditCard className="text-indigo-600 text-2xl" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-800">Payment History</h2>
              <p className="text-gray-500">View your transaction records</p>
            </div>
          </motion.div>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <motion.button 
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            >
            <FiRefreshCw className={`refresh-icon ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
            </motion.button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-xl shadow-md border-l-4 border-blue-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <FiCreditCard className="text-blue-500 text-xl" />
              <h3 className="text-gray-500 text-sm font-medium">Total Transactions</h3>
            </div>
            <p className="text-3xl font-bold text-gray-800">{history.length}</p>
          </motion.div>
          
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-xl shadow-md border-l-4 border-indigo-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <FiFileText className="text-indigo-500 text-xl" />
              <h3 className="text-gray-500 text-sm font-medium">Total Amount</h3>
            </div>
            <p className="text-3xl font-bold text-gray-800">{formatCurrency(totalSpent)}</p>
          </motion.div>
          
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-xl shadow-md border-l-4 border-green-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <FiCreditCard className="text-green-500 text-xl" />
              <h3 className="text-gray-500 text-sm font-medium">Total Credits</h3>
            </div>
            <p className="text-3xl font-bold text-gray-800">{totalCredits}</p>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 mb-6 rounded-xl shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by amount, method or credits..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <FiSearch className="absolute left-3 top-3 text-gray-400" />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Range</label>
              <select
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
              >
                <option value="all">All Time</option>
                <option value="year">This Year</option>
                <option value="month">This Month</option>
              </select>
            </div>
          </div>
        </div>

        {/* Payment History Table */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date & Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Credits</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center">
                      <div className="flex justify-center items-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <svg
                          className="h-16 w-16 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <p className="mt-2 text-lg font-medium">No payments found</p>
                        <p className="text-sm">Try adjusting your filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((payment) => (
                    <motion.tr 
                      key={payment.id}
                      className="payment-row hover:bg-gray-50 transition-colors"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{formatDate(payment.payment_date)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(payment.amount)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          {payment.credits} credits
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${getMethodColor(payment.method)}`}>
                          {payment.method}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {payment.invoice_url ? (
                          <a
                            href={payment.invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 hover:underline"
                            data-tooltip-id="invoice-tooltip"
                            data-tooltip-content="Download invoice"
                          >
                            <FiDownload />
                            Invoice
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Tooltip id="invoice-tooltip" place="top" effect="solid" />
    </motion.div>
  );
};

export default PaymentHistory;