import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [userConversations, setUserConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'messages'
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard' or 'analytics'
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Check if user is admin, if not redirect to login
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user.role || user.role !== 'admin') {
      navigate('/login');
    }
  }, [navigate]);

  // Handle click outside profile dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownOpen && !event.target.closest('.profile-dropdown')) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileDropdownOpen]);

  // Fetch users data from database
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem('token');
        console.log('Token:', token); // Debug token
        
        const response = await axios.get('http://localhost:5000/api/admin/users', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('API Response:', response.data); // Debug response
        setUsers(response.data.users);
      } catch (error) {
        console.error('Error fetching users:', error);
        console.error('Error details:', error.response?.data); // Debug error details
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Filter users based on search and filters
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || 
      (statusFilter === 'active' && user.isActive) || 
      (statusFilter === 'inactive' && !user.isActive);
    const matchesDate = !dateFilter || new Date(user.createdAt).toISOString().split('T')[0] === dateFilter;
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
  };

  // Fetch user conversation history
  const fetchUserConversations = async (userId) => {
    setLoadingConversations(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/admin/users/${userId}/conversations`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setUserConversations(response.data.conversations);
    } catch (error) {
      console.error('Error fetching user conversations:', error);
      console.error('Error response:', error.response?.data);
      alert(`Failed to fetch conversation history: ${error.response?.data?.details || error.message}`);
    } finally {
      setLoadingConversations(false);
    }
  };

  // Handle view history button click
  const handleViewHistory = async (user) => {
    setSelectedUser(user);
    setShowHistoryModal(true);
    await fetchUserConversations(user.id);
  };

  // Close history modal
  const closeHistoryModal = () => {
    setShowHistoryModal(false);
    setSelectedUser(null);
    setUserConversations([]);
    setSelectedConversation(null);
    setViewMode('list');
  };

  // Handle conversation click
  const handleConversationClick = (conversation) => {
    setSelectedConversation(conversation);
    setViewMode('messages');
  };

  // Go back to conversation list
  const goBackToList = () => {
    setSelectedConversation(null);
    setViewMode('list');
  };

  // Fetch analytics data
  const fetchAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/analytics', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setAnalyticsData(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      alert('Failed to fetch analytics data');
    } finally {
      setLoadingAnalytics(false);
    }
  };

  // Handle user status toggle
  const handleStatusToggle = async (userId, currentStatus) => {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';
    
    if (!window.confirm(`Are you sure you want to ${action} this user?`)) {
      return;
    }

    setUpdatingStatus(prev => ({ ...prev, [userId]: true }));

    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(
        `http://localhost:5000/api/admin/users/${userId}/status`,
        { isActive: newStatus },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      // Update the user in the local state
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId 
            ? { 
                ...user, 
                isActive: newStatus,
                // Reset warning counter if reactivating
                highRiskCount: newStatus ? 0 : user.highRiskCount
              }
            : user
        )
      );

      alert(response.data.message);
    } catch (error) {
      console.error('Error updating user status:', error);
      alert(error.response?.data?.error || 'Failed to update user status');
    } finally {
      setUpdatingStatus(prev => ({ ...prev, [userId]: false }));
    }
  };

  // Analytics Chart Components
  const UserStatusChart = ({ data }) => {
    const total = data.activeUsers + data.inactiveUsers;
    const activePercentage = total > 0 ? (data.activeUsers / total) * 100 : 0;
    const inactivePercentage = total > 0 ? (data.inactiveUsers / total) * 100 : 0;

    return (
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">User Status Distribution</h3>
        <div className="flex items-center space-x-6">
          <div className="relative w-32 h-32">
            <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 32 32">
              <circle
                cx="16"
                cy="16"
                r="14"
                stroke="#e5e7eb"
                strokeWidth="3"
                fill="none"
              />
              <circle
                cx="16"
                cy="16"
                r="14"
                stroke="#10b981"
                strokeWidth="3"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 14}`}
                strokeDashoffset={`${2 * Math.PI * 14 * (1 - activePercentage / 100)}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold text-slate-800">{Math.round(activePercentage)}%</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm text-slate-600">Active: {data.activeUsers}</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-sm text-slate-600">Inactive: {data.inactiveUsers}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const WarningDistributionChart = ({ data }) => {
    const total = Object.values(data.warningDistribution).reduce((sum, val) => sum + val, 0);
    
    return (
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Warning Distribution</h3>
        <div className="space-y-3">
          {Object.entries(data.warningDistribution).map(([category, count], index) => {
            const percentage = total > 0 ? (count / total) * 100 : 0;
            const colors = ['bg-green-500', 'bg-yellow-500', 'bg-red-500'];
            
            return (
              <div key={category} className="flex items-center space-x-3">
                <div className="w-24 text-sm text-slate-600">{category}</div>
                <div className="flex-1 bg-slate-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${colors[index]}`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                <div className="w-12 text-sm font-medium text-slate-700">{count}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const UserEngagementChart = ({ data }) => {
    const total = Object.values(data.engagementLevels).reduce((sum, val) => sum + val, 0);
    
    return (
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">User Engagement Levels</h3>
        <div className="space-y-4">
          {Object.entries(data.engagementLevels).map(([level, count], index) => {
            const percentage = total > 0 ? (count / total) * 100 : 0;
            const colors = ['bg-blue-500', 'bg-cyan-500', 'bg-slate-400'];
            
            return (
              <div key={level} className="flex items-center space-x-3">
                <div className="w-20 text-sm text-slate-600">{level}</div>
                <div className="flex-1 bg-slate-200 rounded-full h-3">
                  <div 
                    className={`h-3 rounded-full ${colors[index]}`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                <div className="w-12 text-sm font-medium text-slate-700">{count}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const MonthlyActivityChart = ({ data }) => {
    const maxUsers = Math.max(...data.monthlyData.map(d => d.users));
    
    return (
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Monthly User Registration</h3>
        <div className="flex items-end space-x-2 h-32">
          {data.monthlyData.map((item, index) => (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div 
                className="w-full bg-gradient-to-t from-indigo-500 to-indigo-400 rounded-t"
                style={{ 
                  height: `${maxUsers > 0 ? (item.users / maxUsers) * 100 : 0}%`,
                  minHeight: '4px'
                }}
              ></div>
              <span className="text-xs text-slate-500 mt-2">{item.month}</span>
              <span className="text-xs font-medium text-slate-700">{item.users}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Helper functions for avatar generation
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

  return (
    <div className="bg-slate-100 text-slate-800 flex min-h-screen">
      {/* Sidebar */}
      <aside 
        className={`bg-white text-slate-800 w-64 space-y-6 py-7 px-2 absolute inset-y-0 left-0 transform transition duration-300 ease-in-out z-30 shadow-lg md:relative ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-4">
          <a href="#" className="text-slate-900 flex items-center space-x-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <path d="M12 8v4l2 1"></path>
            </svg>
            <span className="text-2xl font-bold">SafeTrace</span>
          </a>
        </div>

        {/* Navigation */}
        <nav className="px-4">
          <button 
            onClick={() => setCurrentView('dashboard')}
            className={`w-full flex items-center space-x-3 p-2 rounded-md transition duration-200 ${
              currentView === 'dashboard' 
                ? 'bg-indigo-100 text-indigo-800 font-semibold' 
                : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9,22 9,12 15,12 15,22"></polyline>
            </svg>
            <span>Dashboard</span>
          </button>
          
                      <button 
              onClick={() => {
                setCurrentView('analytics');
                if (!analyticsData) {
                  fetchAnalytics();
                }
              }}
              className={`w-full flex items-center space-x-3 p-2 rounded-md mt-2 transition duration-200 ${
                currentView === 'analytics' 
                  ? 'bg-indigo-100 text-indigo-800 font-semibold' 
                  : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"></line>
                <line x1="12" y1="20" x2="12" y2="4"></line>
                <line x1="6" y1="20" x2="6" y2="14"></line>
              </svg>
              <span>Analytics</span>
            </button>
          
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="flex items-center justify-between p-4 bg-white border-b border-slate-200">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-500 hover:text-slate-800 md:hidden"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <h1 className="text-xl font-semibold text-slate-800">
            {currentView === 'dashboard' ? 'User Chat Histories' : 'Analytics Dashboard'}
          </h1>
          <div className="flex items-center space-x-4 relative profile-dropdown">
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center space-x-2 text-slate-600 hover:text-slate-800 transition-colors"
              >
                <img src="https://placehold.co/40x40/E2E8F0/475569?text=A" className="w-8 h-8 rounded-full" alt="Admin avatar" />
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6,9 12,15 18,9"></polyline>
                </svg>
              </button>
              
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-slate-200 z-50">
                  <div className="py-1">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 flex items-center space-x-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16,17 21,12 16,7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                      </svg>
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

                 {/* Content Area */}
         <main className="flex-1 p-4 md:p-6 lg:p-8">
           {currentView === 'dashboard' ? (
             <div className="bg-white p-6 rounded-xl shadow-md">
             {/* Summary Statistics */}
             <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
               <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                 <div className="flex items-center">
                   <div className="p-2 bg-blue-100 rounded-lg">
                     <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
                     </svg>
                   </div>
                   <div className="ml-4">
                     <p className="text-sm font-medium text-blue-600">Total Users</p>
                     <p className="text-2xl font-bold text-blue-900">{users.length}</p>
                   </div>
                 </div>
               </div>
               <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                 <div className="flex items-center">
                   <div className="p-2 bg-green-100 rounded-lg">
                     <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                     </svg>
                   </div>
                   <div className="ml-4">
                     <p className="text-sm font-medium text-green-600">Active Users</p>
                     <p className="text-2xl font-bold text-green-900">{users.filter(u => u.isActive).length}</p>
                   </div>
                 </div>
               </div>
               <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                 <div className="flex items-center">
                   <div className="p-2 bg-red-100 rounded-lg">
                     <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728"></path>
                     </svg>
                   </div>
                   <div className="ml-4">
                     <p className="text-sm font-medium text-red-600">Inactive Users</p>
                     <p className="text-2xl font-bold text-red-900">{users.filter(u => !u.isActive).length}</p>
                   </div>
                 </div>
               </div>
               <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                 <div className="flex items-center">
                   <div className="p-2 bg-purple-100 rounded-lg">
                     <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                     </svg>
                   </div>
                   <div className="ml-4">
                     <p className="text-sm font-medium text-purple-600">Total Chats</p>
                     <p className="text-2xl font-bold text-purple-900">
                       {(() => {
                         const total = users.reduce((sum, u) => sum + (u.totalChats || 0), 0);
                         console.log('Total Chats Calculation:', { users, total }); // Debug calculation
                         return total;
                       })()}
                     </p>
                   </div>
                 </div>
               </div>
               <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                 <div className="flex items-center">
                   <div className="p-2 bg-orange-100 rounded-lg">
                     <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"></path>
                     </svg>
                   </div>
                   <div className="ml-4">
                     <p className="text-sm font-medium text-orange-600">Total Messages</p>
                     <p className="text-2xl font-bold text-orange-900">
                       {(() => {
                         const total = users.reduce((sum, u) => sum + (u.totalMessages || 0), 0);
                         console.log('Total Messages Calculation:', { users, total }); // Debug calculation
                         return total;
                       })()}
                     </p>
                   </div>
                 </div>
               </div>
             </div>
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <input 
                type="text" 
                placeholder="Search by name or email..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input 
                type="date" 
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                placeholder="Filter by joined date"
                className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2 text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2 text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Filter by Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setDateFilter('');
                  setStatusFilter('');
                }}
                className="w-full bg-indigo-400 hover:bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg transition duration-300"
              >
                Clear Filters
              </button>
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  <span className="ml-2 text-slate-600">Loading users...</span>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500">No users found</p>
                </div>
              ) : (
                <table className="w-full text-left">
                                   <thead className="border-b-2 border-slate-200">
                   <tr>
                     <th className="p-4 text-sm font-semibold text-slate-500 uppercase">User</th>
                     <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Joined Date</th>
                     <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Total Chats</th>
                     <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Total Messages</th>
                                           <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Last Active</th>
                      <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Warnings</th>
                      <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Status</th>
                      <th className="p-4 text-sm font-semibold text-slate-500 uppercase">Actions</th>
                   </tr>
                 </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4">
                          <div className="flex items-center space-x-3">
                            <img 
                              src={`https://placehold.co/40x40/${getAvatarColor(user.name)}/${getAvatarTextColor(user.name)}?text=${getInitials(user.name)}`} 
                              className="w-10 h-10 rounded-full" 
                              alt="User avatar" 
                            />
                            <div>
                              <p className="font-semibold">{user.name}</p>
                              <p className="text-sm text-slate-500">{user.email}</p>
                            </div>
                          </div>
                        </td>
                                                 <td className="p-4 text-slate-600">
                           {new Date(user.createdAt).toLocaleDateString()}
                         </td>
                         <td className="p-4 text-slate-600">{user.totalChats || 0}</td>
                         <td className="p-4 text-slate-600">{user.totalMessages || 0}</td>
                                                   <td className="p-4 text-slate-600">
                            {user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Never'}
                          </td>
                          <td className="p-4 text-slate-600">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              user.highRiskCount === 0 
                                ? 'bg-green-100 text-green-800' 
                                : user.highRiskCount <= 2 
                                ? 'bg-yellow-100 text-yellow-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {user.highRiskCount || 0}
                            </span>
                          </td>
                                                   <td className="p-4">
                            <button
                              onClick={() => handleStatusToggle(user.id, user.isActive)}
                              disabled={updatingStatus[user.id]}
                              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                                user.isActive
                                  ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                  : 'bg-red-100 text-red-800 hover:bg-red-200'
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                              {updatingStatus[user.id] ? (
                                <div className="flex items-center">
                                  <div className="animate-spin rounded-full h-3 w-3 border-b border-current mr-1"></div>
                                  Updating...
                                </div>
                              ) : (
                                user.isActive ? 'Active' : 'Inactive'
                              )}
                            </button>
                          </td>
                         <td className="p-4">
                           <button 
                             onClick={() => handleViewHistory(user)}
                             className="text-indigo-600 hover:text-indigo-800 font-semibold hover:underline transition-colors"
                           >
                             View History
                           </button>
                         </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : (
          // Analytics View
          <div className="space-y-6">
            {loadingAnalytics ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                <span className="ml-2 text-slate-600">Loading analytics...</span>
              </div>
            ) : analyticsData ? (
              <>
                {/* Analytics Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                  <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Total Users</p>
                        <p className="text-2xl font-bold text-slate-800">{analyticsData.totalUsers}</p>
                      </div>
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Total Conversations</p>
                        <p className="text-2xl font-bold text-slate-800">{analyticsData.totalConversations}</p>
                      </div>
                      <div className="p-3 bg-purple-100 rounded-lg">
                        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Recent Activity</p>
                        <p className="text-2xl font-bold text-slate-800">{analyticsData.recentActivity}</p>
                        <p className="text-xs text-slate-500">Last 7 days</p>
                      </div>
                      <div className="p-3 bg-green-100 rounded-lg">
                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Active Users</p>
                        <p className="text-2xl font-bold text-slate-800">{analyticsData.activeUsers}</p>
                        <p className="text-xs text-slate-500">{Math.round((analyticsData.activeUsers / analyticsData.totalUsers) * 100)}% of total</p>
                      </div>
                      <div className="p-3 bg-cyan-100 rounded-lg">
                        <svg className="w-6 h-6 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <UserStatusChart data={analyticsData} />
                  <WarningDistributionChart data={analyticsData} />
                  <div className="lg:col-span-2">
                    <UserEngagementChart data={analyticsData} />
                  </div>
                  <div className="lg:col-span-2">
                    <MonthlyActivityChart data={analyticsData} />
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-slate-500">No analytics data available</p>
              </div>
            )}
          </div>
        )}
        </main>
      </div>

      {/* Conversation History Modal */}
      {showHistoryModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center space-x-3">
                <img 
                  src={`https://placehold.co/40x40/${getAvatarColor(selectedUser.name)}/${getAvatarTextColor(selectedUser.name)}?text=${getInitials(selectedUser.name)}`} 
                  className="w-10 h-10 rounded-full" 
                  alt="User avatar" 
                />
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{selectedUser.name}</h2>
                  <p className="text-sm text-slate-600">{selectedUser.email}</p>
                </div>
              </div>
              <button
                onClick={closeHistoryModal}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              {loadingConversations ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  <span className="ml-2 text-slate-600">Loading conversations...</span>
                </div>
              ) : userConversations.length === 0 ? (
                <div className="text-center py-8">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto text-slate-400 mb-4">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  <p className="text-slate-500 text-lg">No conversations found</p>
                  <p className="text-slate-400 text-sm">This user hasn't had any conversations yet.</p>
                </div>
              ) : viewMode === 'list' ? (
                // Conversation List View
                <div className="space-y-4">
                  {userConversations.map((conversation, index) => (
                    <div 
                      key={conversation.id || index} 
                      className="bg-slate-50 rounded-lg p-4 border border-slate-200 hover:bg-slate-100 cursor-pointer transition-colors"
                      onClick={() => handleConversationClick(conversation)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-3 h-3 bg-cyan-500 rounded-full"></div>
                          <h3 className="font-semibold text-slate-800">
                            Conversation #{index + 1}
                          </h3>
                        </div>
                        <div className="text-sm text-slate-500">
                          {new Date(conversation.createdAt).toLocaleString()}
                        </div>
                      </div>
                      
                      <div className="mt-2 flex items-center justify-between text-sm text-slate-600">
                        <span>Messages: {conversation.messageCount || 0}</span>
                        <span>Duration: {conversation.duration || 'N/A'}</span>
                      </div>
                      
                      {/* Preview of first message */}
                      {conversation.messages && conversation.messages.length > 0 && (
                        <div className="mt-2 text-sm text-slate-500 truncate">
                          "{conversation.messages[0].content.substring(0, 100)}..."
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                // Messages View
                <div>
                  {/* Back Button */}
                  <div className="mb-4">
                    <button
                      onClick={goBackToList}
                      className="flex items-center space-x-2 text-slate-600 hover:text-slate-800 transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="15,18 9,12 15,6"></polyline>
                      </svg>
                      <span>Back to Conversations</span>
                    </button>
                  </div>

                  {/* Conversation Header */}
                  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 mb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-3 h-3 bg-cyan-500 rounded-full"></div>
                        <h3 className="font-semibold text-slate-800">
                          Conversation Details
                        </h3>
                      </div>
                      <div className="text-sm text-slate-500">
                        {new Date(selectedConversation.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm text-slate-600">
                      <span>Messages: {selectedConversation.messageCount || 0}</span>
                      <span>Duration: {selectedConversation.duration || 'N/A'}</span>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {selectedConversation.messages && selectedConversation.messages.length > 0 ? (
                      selectedConversation.messages.map((message, msgIndex) => (
                        <div key={message.id || msgIndex} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] p-3 rounded-lg ${
                            message.role === 'user' 
                              ? 'bg-cyan-500 text-white' 
                              : 'bg-slate-200 text-slate-800'
                          }`}>
                            <p className="text-sm">{message.content}</p>
                            <p className="text-xs mt-1 opacity-70">
                              {new Date(message.createdAt).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-4 text-slate-500">
                        No messages in this conversation
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between p-6 border-t border-slate-200 bg-slate-50">
              <div className="text-sm text-slate-600">
                {viewMode === 'list' ? (
                  `Total Conversations: ${userConversations.length}`
                ) : (
                  `Viewing Conversation • ${selectedConversation?.messageCount || 0} messages`
                )}
              </div>
              <button
                onClick={closeHistoryModal}
                className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
