import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const UserProfile = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      fetchUserData();
    }
  }, [isOpen, user]);

  const fetchUserData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/user/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setUserData(response.data.user);
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarColor = (name) => {
    const colors = ['C4B5FD', 'FCA5A5', '99F6E4', 'FDE68A', 'FECACA', 'BFDBFE', 'A7F3D0', 'FED7AA'];
    const index = name.length % colors.length;
    return colors[index];
  };

  const getAvatarTextColor = (name) => {
    const colors = ['4338CA', '991B1B', '0F766E', '92400E', 'DC2626', '1E40AF', '166534', 'C2410C'];
    const index = name.length % colors.length;
    return colors[index];
  };

  const getWarningColor = (count) => {
    if (count === 0) return 'text-green-400';
    if (count <= 2) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getWarningBgColor = (count) => {
    if (count === 0) return 'bg-green-900/20';
    if (count <= 2) return 'bg-yellow-900/20';
    return 'bg-red-900/20';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
          />
          
          {/* Profile Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-80 bg-slate-800 border-l border-slate-700 z-50 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <h2 className="text-xl font-bold text-slate-200">Profile</h2>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Profile Content */}
            <div className="p-6 space-y-6">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
                </div>
              ) : userData ? (
                <>
                  {/* Avatar and Basic Info */}
                  <div className="text-center space-y-4">
                    <div className="relative inline-block">
                      <img 
                        src={`https://placehold.co/80x80/${getAvatarColor(userData.name)}/${getAvatarTextColor(userData.name)}?text=${getInitials(userData.name)}`} 
                        className="w-20 h-20 rounded-full border-4 border-slate-600" 
                        alt="User avatar" 
                      />
                      <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-slate-800 ${
                        userData.isActive ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold text-slate-200">{userData.name}</h3>
                      <p className="text-slate-400 text-sm">{userData.email}</p>
                      <p className={`text-sm font-medium ${
                        userData.isActive ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {userData.isActive ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>

                  {/* Warning Status */}
                  <div className={`p-4 rounded-lg border ${getWarningBgColor(userData.highRiskCount)} border-slate-600`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={getWarningColor(userData.highRiskCount)}>
                          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                          <line x1="12" y1="9" x2="12" y2="13"></line>
                          <line x1="12" y1="17" x2="12.01" y2="17"></line>
                        </svg>
                        <span className={`font-semibold ${getWarningColor(userData.highRiskCount)}`}>
                          Warning Count
                        </span>
                      </div>
                      <span className={`text-2xl font-bold ${getWarningColor(userData.highRiskCount)}`}>
                        {userData.highRiskCount || 0}
                      </span>
                    </div>
                    
                    <div className="mt-2">
                      <div className="w-full bg-slate-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-300 ${
                            userData.highRiskCount === 0 ? 'bg-green-500' :
                            userData.highRiskCount <= 2 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.min((userData.highRiskCount || 0) * 20, 100)}%` }}
                        ></div>
                      </div>
                      <p className={`text-xs mt-1 ${getWarningColor(userData.highRiskCount)}`}>
                        {userData.highRiskCount === 0 ? 'No warnings' :
                         userData.highRiskCount <= 2 ? `${5 - userData.highRiskCount} warnings remaining` :
                         'Account at risk'}
                      </p>
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Account Details</h4>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-center py-2 border-b border-slate-700">
                        <span className="text-slate-400 text-sm">Member Since</span>
                        <span className="text-slate-200 text-sm">
                          {new Date(userData.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center py-2 border-b border-slate-700">
                        <span className="text-slate-400 text-sm">Account Status</span>
                        <span className={`text-sm font-medium ${
                          userData.isActive ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {userData.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center py-2">
                        <span className="text-slate-400 text-sm">Role</span>
                        <span className="text-slate-200 text-sm capitalize">
                          {userData.role || 'User'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sign Out Button */}
                  <div className="pt-4">
                    <button
                      onClick={() => {
                        logout();
                        onClose();
                      }}
                      className="w-full flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16,17 21,12 16,7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                      </svg>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-slate-400">Failed to load profile data</p>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default UserProfile;
