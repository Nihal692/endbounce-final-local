import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Info, ChevronDown, CreditCard, HelpCircle, LogOut, 
  User, History, Shield, Bell, Settings, Zap 
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import { useCredit } from '../context/CreditContext';
import { FiMenu } from "react-icons/fi"; // add at top with other imports


const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { credits, isLoading } = useCredit();

  const [isHoveringCredits, setIsHoveringCredits] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [hasNotification, setHasNotification] = React.useState(true);

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const formatCredits = (num) => {
    if (!num) return '0';
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/verifier')) return 'Email Verifier';
    if (path.includes('/finder')) return 'Email Finder';
    if (path.includes('/cleaner')) return 'Email Cleaner';
    if (path.includes('/pricing')) return 'Pricing Plans';
    if (path.includes('/integrations')) return 'Integrations';
    if (path.includes('/users')) return 'Manage Users';
    if (path.includes('/credit-logs')) return 'Credit Usage Logs';
    if (path.includes('/settings')) return 'Settings';
    if (path.includes('/payment-history')) return 'Payment History';
    if (path.includes('/help')) return 'Help Desk';
    if (path.includes('/superadmin/dashboard')) return 'Superadmin Dashboard';
    if (path.includes('/superadmin/cleaner')) return 'Cleaner Requests';
    if (path.includes('/superadmin/users')) return 'Manage All Users';
    if (path.includes('/superadmin/infrastructure')) return 'Infrastructure Monitoring';
    if (path.includes('/superadmin/activity-logs')) return 'Activity Logs';
    if (path.includes('/superadmin/verifier-files')) return 'Verifier Files';
    if (path.includes('/superadmin/tickets')) return 'Tickets';
    return 'Dashboard';
  };

  return (
      <motion.div
        className={`fixed top-0 left-0 md:left-72 right-0 h-14 sm:h-20 flex justify-between items-center px-3 sm:px-6 bg-white/80 backdrop-blur-md border-b border-gray-200 z-50 transition-all $
          {isScrolled ? 'shadow-sm' : ''
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
{/* Left section */}
<motion.div
  className="flex items-center gap-2 sm:gap-3 min-w-0 flex-shrink-0"
  initial={{ opacity: 0, x: -20 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ delay: 0.2 }}
>
  {/* Hamburger */}
  <button
    className="md:hidden p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
    onClick={() => window.dispatchEvent(new Event('sidebar:toggle'))}
    aria-label="Open menu"
  >
    <FiMenu className="h-6 w-6" />
  </button>

  <motion.h2 className="flex items-center gap-2 text-base sm:text-lg font-semibold text-gray-800 truncate">
    <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500 flex-none" />
    <span className="truncate max-w-[55vw] sm:max-w-none">{getPageTitle()}</span>
  </motion.h2>
</motion.div>


      {/* Right section - Controls */}
      <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
        {/* Notification Bell */}
        {/* <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                className="relative p-2 rounded-full hover:bg-gray-100 transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Bell className="w-5 h-5 text-gray-600" />
                {hasNotification && (
                  <motion.span
                    className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring' }}
                  />
                )}
              </motion.button>
            </TooltipTrigger>
            <TooltipContent className="bg-white shadow-lg border border-gray-200 p-2">
              <p className="text-sm">Notifications</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider> */}

        {/* Enhanced Credits Display */}
        <TooltipProvider delayDuration={100}>
          <div className="relative group tooltip-wrapper">
            {/* Credits Button */}
              {/* Credits Button */}
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <button
                    onClick={() => navigate('/credits')}
                    className="relative overflow-hidden inline-flex items-center justify-center sm:gap-2 px-3 sm:px-6 py-2 sm:py-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-900 text-white font-semibold shadow-md transition-all duration-300 hover:scale-105 hover:shadow-lg group"
                  >
                    {/* Loading Spinner or Credits Value */}
                    <span className="relative z-10 flex items-center gap-2 text-sm sm:text-base font-bold tracking-wide">
                      {isLoading ? (
                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        <>
                          <span>{formatCredits(credits.remaining)}</span>
                          <span>Credits</span>
                        </>
                      )}
                    </span>

                    {/* Glow hover effect */}
                    <span className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 opacity-0 group-hover:opacity-20 transition-opacity duration-300 rounded-full"></span>
                  </button>
                </motion.div>

            {/* Enhanced Tooltip */}
            <div className="tooltip group-hover:visible min-w-[220px]">
              <div className="flex items-center mb-1">
                <span className="text-yellow-400 mr-1">⭐</span>
                <span className="font-semibold text-blue-700">Email Verification Credits</span>
              </div>
              <div className="text-sm text-gray-700">
                <div className="mb-1">
                  <span className="font-medium">{formatCredits(credits.remaining)}</span> available
                  {credits.total && (
                    <span> of <span className="font-medium">{formatCredits(credits.total)}</span> total</span>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  1 credit = 1 processed email
                  <br />
                  Used for verification & scoring
                </div>
              </div>
            </div>
          </div>
        </TooltipProvider>

        {/* Buy Credits Button */}
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <button
            onClick={() => navigate('/pricing')}
            className="relative overflow-hidden inline-flex items-center justify-center sm:gap-2 px-3 sm:px-6 py-2 sm:py-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-900 text-white font-semibold shadow-md transition-all duration-300 hover:scale-105 hover:shadow-lg group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 animate-pulse group-hover:animate-spin"
              fill="white"
              viewBox="0 0 24 24"
            >
              <path d="M14.187 8.096L15 5.25L15.813 8.096C16.0231 8.83114 16.4171 9.50062 16.9577 10.0413C17.4984 10.5819 18.1679 10.9759 18.903 11.186L21.75 12L18.904 12.813C18.1689 13.0231 17.4994 13.4171 16.9587 13.9577C16.4181 14.4984 16.0241 15.1679 15.814 15.903L15 18.75L14.187 15.904C13.9769 15.1689 13.5829 14.4994 13.0423 13.9587C12.5016 13.4181 11.8321 13.0241 11.097 12.814L8.25 12L11.096 11.187C11.8311 10.9769 12.5006 10.5829 13.0413 10.0423C13.5819 9.50162 13.9759 8.83214 14.186 8.097L14.187 8.096Z"/>
            </svg>
            <span className="hidden sm:inline relative z-10 text-base">Buy Credits</span>
          </button>

        </motion.div>

        {/* User Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <motion.div 
              className="flex items-center space-x-2 cursor-pointer group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                animate={{ boxShadow: ['0 0 0 0px rgba(59, 130, 246, 0)', '0 0 0 3px rgba(59, 130, 246, 0.3)', '0 0 0 0px rgba(59, 130, 246, 0)'] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Avatar className="w-9 h-9 border-2 border-blue-100 group-hover:border-blue-300 transition-colors relative">
                  <AvatarFallback className="bg-gradient-to-r from-blue-500 to-indigo-900 text-white font-bold">
                    {(user?.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}
                  </AvatarFallback>
                  <motion.div
                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </Avatar>
              </motion.div>
              <motion.div animate={{ rotate: [0, 180] }} transition={{ duration: 0.2 }}>
                <ChevronDown className="w-4 h-4 text-gray-500 group-hover:text-gray-700 transition-colors" />
              </motion.div>
            </motion.div>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            className="w-56 py-2 rounded-xl shadow-xl bg-white border border-gray-200" 
            align="end"
            sideOffset={8}
          >
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }} 
              transition={{ duration: 0.2 }}
            >
              <DropdownMenuLabel className="px-4 py-2 flex items-center">
                <User className="w-4 h-4 mr-2 text-gray-500" />
                <span className="font-medium text-gray-800 capitalize">
                  {user?.firstName ? `${user.firstName} ${user.lastName}` : user?.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-gray-100" />
              
              <DropdownMenuItem 
                className="px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer flex items-center"
                onClick={() => navigate('/settings')}
              >
                <Settings className="w-4 h-4 mr-3 text-gray-500" />
                <span>Settings</span>
              </DropdownMenuItem>
              
              <DropdownMenuItem 
                className="px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer flex items-center"
                onClick={() => navigate('/payment-history')}
              >
                <History className="w-4 h-4 mr-3 text-indigo-600" />
                <span>Payment History</span>
              </DropdownMenuItem>
              
              <DropdownMenuItem 
                className="px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer flex items-center"
                onClick={() => navigate('/help')}
              >
                <HelpCircle className="w-4 h-4 mr-3 text-amber-600" />
                <span>Help Desk</span>
              </DropdownMenuItem>
              
              <DropdownMenuSeparator className="bg-gray-100" />
              
              <DropdownMenuItem 
                className="px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 cursor-pointer flex items-center"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-3" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </motion.div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.div>
  );
};

export default Navbar;