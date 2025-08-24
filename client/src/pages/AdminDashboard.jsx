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

  // Check if user is admin, if not redirect to login
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user.role || user.role !== 'admin') {
      navigate('/login');
    }
  }, [navigate]);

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
    const matchesStatus = !statusFilter || user.status === statusFilter;
    const matchesDate = !dateFilter || new Date(user.createdAt).toISOString().split('T')[0] === dateFilter;
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  const handleLogout = () => {
    logout();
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
          <a href="#" className="flex items-center space-x-3 bg-indigo-100 text-indigo-800 font-semibold p-2 rounded-md">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9,22 9,12 15,12 15,22"></polyline>
            </svg>
            <span>Dashboard</span>
          </a>
          
          <a href="#" className="flex items-center space-x-3 text-slate-600 hover:bg-slate-200 hover:text-slate-800 p-2 rounded-md mt-2 transition duration-200">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
            <span>Analytics</span>
          </a>
          <a href="#" className="flex items-center space-x-3 text-slate-600 hover:bg-slate-200 hover:text-slate-800 p-2 rounded-md mt-2 transition duration-200">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            <span>Settings</span>
          </a>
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
          <h1 className="text-xl font-semibold text-slate-800">User Chat Histories</h1>
          <div className="flex items-center space-x-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <img src="https://placehold.co/40x40/E2E8F0/475569?text=A" className="w-8 h-8 rounded-full" alt="Admin avatar" />
          </div>
        </header>

                 {/* Content Area */}
         <main className="flex-1 p-4 md:p-6 lg:p-8">
           <div className="bg-white p-6 rounded-xl shadow-md">
             {/* Summary Statistics */}
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
                     <p className="text-2xl font-bold text-green-900">{users.filter(u => u.status === 'active').length}</p>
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
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-300"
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
                         <td className="p-4">
                           <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                             user.status === 'active' 
                               ? 'bg-green-100 text-green-800' 
                               : 'bg-slate-200 text-slate-800'
                           }`}>
                             {user.status === 'active' ? 'Active' : 'Inactive'}
                           </span>
                         </td>
                         <td className="p-4">
                           <button className="text-indigo-600 hover:text-indigo-800 font-semibold">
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
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
