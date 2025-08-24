import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const ChatInterface = () => {
  const { isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownOpen && !event.target.closest('.profile-dropdown')) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileDropdownOpen]);

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
    navigate('/');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const maxHeight = 200;
      if (textareaRef.current.scrollHeight > maxHeight) {
        textareaRef.current.style.height = `${maxHeight}px`;
        textareaRef.current.style.overflowY = 'auto';
      } else {
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        textareaRef.current.style.overflowY = 'hidden';
      }
    }
  }, [message]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    // Check if user is logged in before sending message
    if (!isLoggedIn) {
      setError('Please login or sign up to send messages');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // Create new conversation if none exists
      let conversationId = currentConversationId;
      if (!conversationId) {
        const conversationResponse = await axios.post('http://localhost:5000/api/chat/conversation', {
          title: "New Chat"
        }, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        conversationId = conversationResponse.data.conversation.id;
        setCurrentConversationId(conversationId);
      }

      const response = await axios.post('http://localhost:5000/api/chat/message', {
        message: message.trim(),
        conversationId: conversationId
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const newMessage = {
        id: response.data.savedMessage.id,
        text: response.data.savedMessage.text,
        timestamp: new Date(response.data.savedMessage.timestamp).toLocaleTimeString(),
        response: response.data.savedMessage.response
      };
      
      setMessages(prev => [...prev, newMessage]);
      setMessage('');
      setError(''); // Clear any previous errors
      
      // Refresh conversations list
      loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Load conversations when user logs in
  const loadConversations = async () => {
    if (isLoggedIn) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/chat/conversations', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        setConversations(response.data.conversations);
      } catch (error) {
        console.error('Error loading conversations:', error);
      }
    }
  };

  // Load conversation messages
  const loadConversation = async (conversationId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/chat/conversation/${conversationId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const conversationMessages = response.data.conversation.messages.map(msg => ({
        id: msg.id,
        text: msg.text,
        timestamp: new Date(msg.createdAt).toLocaleTimeString(),
        response: msg.response
      }));
      
      setMessages(conversationMessages);
      setCurrentConversationId(conversationId);
      setError('');
    } catch (error) {
      console.error('Error loading conversation:', error);
      setError('Failed to load conversation');
    }
  };

  // Start with fresh chat when user logs in
  useEffect(() => {
    if (isLoggedIn) {
      setMessages([]);
      setError('');
      setCurrentConversationId(null);
      loadConversations();
    }
  }, [isLoggedIn]);

  return (
    <div className="bg-slate-900 text-gray-200 flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`bg-slate-800 text-gray-100 w-64 lg:w-72 space-y-6 py-7 px-2 transition duration-300 ease-in-out border-r border-slate-700 ${
        sidebarOpen ? 'block' : 'hidden'
      }`}>
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-4">
          <a href="#" className="text-white flex items-center space-x-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <path d="M12 8v4l2 1"></path>
            </svg>
            <span className="text-2xl font-bold">SafeTrace</span>
          </a>
          {/* Close button */}
          <button 
            onClick={() => setSidebarOpen(false)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

                 {/* New Chat Button */}
         <div className="px-4">
           <button 
             onClick={() => {
               setMessages([]);
               setError('');
               setCurrentConversationId(null);
               // Start a completely fresh conversation
             }}
             className="w-full flex items-center justify-center bg-cyan-500 hover:bg-cyan-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-300 ease-in-out shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
           >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 w-5 h-5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            New Chat
          </button>
        </div>

                 {/* Conversation History */}
         <nav className="flex-1 px-4 overflow-y-auto" style={{ height: 'calc(100% - 120px)' }}>
           <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Chat History</p>
           {conversations.length > 0 ? (
             <div className="space-y-2">
               {conversations.map((conversation) => (
                 <div 
                   key={conversation.id} 
                   onClick={() => loadConversation(conversation.id)}
                   className={`flex items-center space-x-3 text-gray-300 hover:bg-slate-700 hover:text-white p-2 rounded-md transition duration-200 cursor-pointer ${
                     currentConversationId === conversation.id ? 'bg-slate-700 text-white' : ''
                   }`}
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                     <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                   </svg>
                   <div className="flex-1 min-w-0">
                     <div className="truncate font-medium">{conversation.title}</div>
                     <div className="text-xs text-gray-500">
                       {conversation._count.messages} messages • {new Date(conversation.updatedAt).toLocaleDateString()}
                     </div>
                   </div>
                 </div>
               ))}
             </div>
           ) : (
             <div className="text-gray-500 text-sm">No conversations yet</div>
           )}
         </nav>
      </aside>
      


      {/* Main Content */}
      <div className="flex-1 flex flex-col relative">
                 {/* Header with Hamburger Menu and User Profile */}
         <header className="flex items-center justify-between p-4 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700">
           {!sidebarOpen && (
             <button 
               onClick={() => setSidebarOpen(true)}
               className="text-gray-400 hover:text-white"
             >
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                 <line x1="3" y1="6" x2="21" y2="6"></line>
                 <line x1="3" y1="12" x2="21" y2="12"></line>
                 <line x1="3" y1="18" x2="21" y2="18"></line>
               </svg>
             </button>
           )}
          <div className="lg:w-6"></div> {/* Spacer to balance the layout on large screens */}
          <div className="flex items-center">
            <span className="text-lg font-semibold hidden sm:block">SafeTrace Chat</span>
          </div>
          <div className="flex items-center space-x-2">
            {!isLoggedIn ? (
              <div className="flex space-x-2">
                <Link
                  to="/login"
                  className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm transition-colors"
                >
                  Sign Up
                </Link>
              </div>
                         ) : (
               <div className="relative profile-dropdown">
                 <button 
                   onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                   className="text-gray-400 hover:text-white transition-colors"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                     <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                     <circle cx="12" cy="7" r="4"></circle>
                   </svg>
                 </button>
                 
                 {/* Profile Dropdown */}
                 {profileDropdownOpen && (
                   <div className="absolute right-0 mt-2 w-48 bg-slate-800 rounded-lg shadow-lg border border-slate-700 z-50">
                     <div className="py-1">
                                               <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-slate-700 hover:text-white transition-colors"
                        >
                          Logout
                        </button>
                     </div>
                   </div>
                 )}
               </div>
             )}
          </div>
        </header>

        {/* Centered Chat Container */}
        <div className="flex-1 flex flex-col items-center w-full overflow-y-auto">
          <main className="w-full max-w-4xl flex-grow flex flex-col justify-end px-4 md:px-6">
            {messages.length === 0 ? (
              <div className="flex items-start gap-3 my-4">
                <div className="bg-slate-800 p-2 rounded-full">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400 w-6 h-6">
                    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                    <path d="M12 8v4l2 1"></path>
                  </svg>
                </div>
                <div className="bg-slate-800 p-4 rounded-lg rounded-tl-none shadow-md max-w-lg">
                  <p className="text-gray-200">Hello! How can I assist you today?</p>
                  {!isLoggedIn && (
                    <p className="text-sm text-cyan-400 mt-2">
                      You can view the chat, but you'll need to login to send messages.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div key={msg.id} className="space-y-4">
                    {/* User Message */}
                    <div className="flex items-start gap-3 justify-end">
                      <div className="bg-cyan-800 p-4 rounded-lg rounded-br-none shadow-md max-w-lg">
                        <p className="text-white">{msg.text}</p>
                        <p className="text-xs text-cyan-200 mt-1">{msg.timestamp}</p>
                      </div>
                      <div className="bg-slate-800 p-2 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400 w-6 h-6">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                          <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                      </div>
                    </div>
                    {/* Server Response */}
                    <div className="flex items-start gap-3">
                      <div className="bg-slate-800 p-2 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400 w-6 h-6">
                          <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                          <path d="M12 8v4l2 1"></path>
                        </svg>
                      </div>
                      <div className="bg-slate-800 p-4 rounded-lg rounded-tl-none shadow-md max-w-lg">
                        <p className="text-gray-200">{msg.response}</p>
                        <p className="text-xs text-gray-500 mt-1">{msg.timestamp}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </main>

          {/* Error Message */}
          {error && (
            <div className="px-4 py-2 bg-red-900/50 border-t border-red-700">
              <div className="flex items-center justify-between">
                <p className="text-red-300 text-sm">{error}</p>
                {!isLoggedIn && (
                  <div className="flex space-x-2">
                    <Link
                      to="/login"
                      className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Chat Input */}
          <footer className="w-full p-4 md:p-6 bg-slate-900">
            <div className="max-w-3xl mx-auto">
              <form onSubmit={handleSendMessage} className="relative">
                                 <textarea
                   ref={textareaRef}
                   value={message}
                   onChange={(e) => setMessage(e.target.value)}
                   onKeyPress={handleKeyPress}
                   placeholder={isLoggedIn ? "Type your message here..." : "Type your message (login required to send)..."}
                   className="w-full bg-slate-800 border-2 border-slate-700 rounded-xl p-4 pr-16 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition duration-300 resize-none"
                   rows="1"
                   disabled={loading}
                 />
                <button 
                  type="submit"
                  disabled={!message.trim() || loading}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-cyan-500 hover:bg-cyan-600 rounded-lg text-white transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                      <line x1="22" y1="2" x2="11" y2="13"></line>
                      <polygon points="22,2 15,22 11,13 2,9"></polygon>
                    </svg>
                  )}
                </button>
              </form>
              <p className="text-xs text-center text-slate-500 mt-2">
                SafeTrace can make mistakes. Consider checking important information.
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
