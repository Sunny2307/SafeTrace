import { useState, useEffect, useRef, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import CountdownTimer from './CountdownTimer';
import UserProfile from './UserProfile';

// Preload the GLTF model
useGLTF.preload('/models/scene.gltf');

const ChatInterface = () => {
  const { isLoggedIn, logout, user } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [userStatus, setUserStatus] = useState(null);
  const [accountDeactivated, setAccountDeactivated] = useState(false);
  const [showCountdown, setShowCountdown] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recognitionRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownOpen && !event.target.closest('.profile-dropdown')) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileDropdownOpen]);

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
    navigate('/');
  };

  // Voice recording functions
  const startVoiceRecording = async () => {
    try {
      // Check if browser supports speech recognition
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'en-US';
        
        recognitionRef.current.onstart = () => {
          setIsListening(true);
          if (window.showToast) {
            window.showToast('Listening... Click microphone again to stop', 'info', 3000, 'top-center');
          }
        };
        
        recognitionRef.current.onresult = (event) => {
          let finalTranscript = '';
          let interimTranscript = '';
          
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }
          
          // Update message with both final and interim results
          if (finalTranscript || interimTranscript) {
            setMessage(prev => {
              // Remove any previous interim text and add new content
              const baseText = prev.replace(/\[interim\].*$/, '').trim();
              const newText = baseText + (baseText ? ' ' : '') + finalTranscript + (interimTranscript ? ` [interim]${interimTranscript}` : '');
              return newText;
            });
          }
        };
        
        recognitionRef.current.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          if (window.showToast) {
            window.showToast('Voice recognition failed. Please try again.', 'error', 3000, 'top-center');
          }
        };
        
        recognitionRef.current.onend = () => {
          // Only stop listening if user manually stopped it
          if (!isListening) {
            setIsListening(false);
          } else {
            // Restart if it was an automatic end
            setTimeout(() => {
              if (isListening) {
                recognitionRef.current.start();
              }
            }, 100);
          }
        };
        
        recognitionRef.current.start();
      } else {
        if (window.showToast) {
          window.showToast('Voice recognition not supported in this browser.', 'error', 4000, 'top-center');
        }
      }
    } catch (error) {
      console.error('Error starting voice recording:', error);
      setIsListening(false);
      if (window.showToast) {
        window.showToast('Failed to start voice recording.', 'error', 3000, 'top-center');
      }
    }
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      
      // Clean up interim text when stopping
      setMessage(prev => prev.replace(/\[interim\].*$/, '').trim());
      
      if (window.showToast) {
        window.showToast('Voice recording stopped', 'info', 2000, 'top-center');
      }
    }
  };

  const handleMicClick = () => {
    if (isListening) {
      stopVoiceRecording();
    } else {
      startVoiceRecording();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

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

  const createNewConversation = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5000/api/chat/conversation', {
        title: "New Chat"
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return response.data.conversation.id;
    } catch (error) {
      console.error('Error creating conversation:', error);
      throw error;
    }
  };

  const startNewChat = async () => {
    try {
      setMessages([]);
      setError('');
      setCurrentConversationId(null);
      // Don't create conversation yet - wait for first message
    } catch (error) {
      console.error('Error starting new chat:', error);
      setError('Failed to start new chat');
    }
  };

  const deleteConversation = async (conversationId, e) => {
    e.stopPropagation(); // Prevent triggering the conversation load
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/chat/conversation/${conversationId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // If this was the current conversation, clear it
      if (currentConversationId === conversationId) {
        setMessages([]);
        setCurrentConversationId(null);
      }
      
      // Reload conversations
      await loadConversations();
    } catch (error) {
      console.error('Error deleting conversation:', error);
      setError('Failed to delete conversation');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (!isLoggedIn) {
      setError('Please login or sign up to send messages');
      return;
    }
    setLoading(true);
    try {
      let conversationId = currentConversationId;
      
      // Create new conversation if none exists
      if (!conversationId) {
        conversationId = await createNewConversation();
        setCurrentConversationId(conversationId);
        // Reload conversations to show the new one
        await loadConversations();
      }

      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5000/api/chat/message', {
        message: message.trim(),
        conversationId: conversationId
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const newMessage = {
        id: response.data.savedMessage.id,
        text: response.data.savedMessage.text,
        timestamp: new Date(response.data.savedMessage.timestamp).toLocaleTimeString(),
        response: response.data.savedMessage.response,
        toxicityCheck: response.data.toxicityCheck
      };
      
      setMessages(prev => [...prev, newMessage]);
      setMessage('');
      setError('');
      
      // Handle warnings and toxicity checks
      if (response.data.toxicityCheck) {
        const { riskLevel, riskScore } = response.data.toxicityCheck;
        
        // Update user status from response
        if (response.data.userStatus) {
          setUserStatus(response.data.userStatus);
          setWarningCount(response.data.userStatus.highRiskCount || 0);
        }
        
        if (riskLevel === 'high' || riskScore > 0.7) {
          const newWarningCount = response.data.userStatus?.highRiskCount || (warningCount || 0) + 1;
          
          // Show warning for 3 seconds
          setShowWarning(true);
          setTimeout(() => {
            setShowWarning(false);
          }, 3000);
          
          // Check if user has reached 5 warnings
          if (newWarningCount >= 5) {
            setShowCountdown(true);
          }
        }
      }
      
      // Check if account was deactivated
      if (response.data.message.includes('account has been deactivated')) {
        setAccountDeactivated(true);
        setTimeout(() => {
          logout();
        }, 3000); // Give user 3 seconds to see the message
      }
      
      // Reload conversations to update the list
      await loadConversations();
      
      // Refresh user status after sending message
      await checkUserStatus();
    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const checkUserStatus = async () => {
    if (isLoggedIn) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/user/status', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setUserStatus(response.data.user);
        
        if (!response.data.user.isActive) {
          setAccountDeactivated(true);
          logout();
        }
      } catch (error) {
        console.error('Error checking user status:', error);
        if (error.response?.status === 403) {
          setAccountDeactivated(true);
          logout();
        }
      }
    }
  };

  const loadConversations = async () => {
    if (isLoggedIn) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/chat/conversations', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setConversations(response.data.conversations);
      } catch (error) {
        console.error('Error loading conversations:', error);
      }
    }
  };

  const loadConversation = async (conversationId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/chat/conversation/${conversationId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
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

  useEffect(() => {
    if (isLoggedIn) {
      setMessages([]);
      setError('');
      setCurrentConversationId(null);
      checkUserStatus();
      loadConversations();
    }
  }, [isLoggedIn]);

  // Cleanup voice recording on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Floating Particles Component
  const FloatingParticles = () => {
    const particlesRef = useRef([]);
    const containerRef = useRef(null);
    
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;
      
      const particles = [];
      const particleCount = 50;
      
      // Create particles
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'absolute rounded-full pointer-events-none';
        particle.style.width = `${Math.random() * 4 + 2}px`;
        particle.style.height = particle.style.width;
        particle.style.background = `rgba(6, 182, 212, ${Math.random() * 0.3 + 0.1})`;
        particle.style.boxShadow = `0 0 ${Math.random() * 10 + 5}px rgba(6, 182, 212, 0.5)`;
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.transition = 'all 0.1s ease-out';
        
        container.appendChild(particle);
        particles.push({
          element: particle,
          x: parseFloat(particle.style.left),
          y: parseFloat(particle.style.top),
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size: parseFloat(particle.style.width)
        });
      }
      
      particlesRef.current = particles;
      
      // Animation loop
      let animationId;
      const animate = () => {
        particles.forEach(particle => {
          // Update position
          particle.x += particle.vx;
          particle.y += particle.vy;
          
          // Bounce off edges
          if (particle.x <= 0 || particle.x >= 100) {
            particle.vx *= -1;
            particle.x = Math.max(0, Math.min(100, particle.x));
          }
          if (particle.y <= 0 || particle.y >= 100) {
            particle.vy *= -1;
            particle.y = Math.max(0, Math.min(100, particle.y));
          }
          
          // Apply position
          particle.element.style.left = `${particle.x}%`;
          particle.element.style.top = `${particle.y}%`;
          
          // Add subtle size animation
          const scale = 1 + Math.sin(Date.now() * 0.001 + particle.x) * 0.2;
          particle.element.style.transform = `scale(${scale})`;
        });
        
        animationId = requestAnimationFrame(animate);
      };
      
      animate();
      
      return () => {
        if (animationId) {
          cancelAnimationFrame(animationId);
        }
        particles.forEach(particle => {
          if (particle.element.parentNode) {
            particle.element.parentNode.removeChild(particle.element);
          }
        });
      };
    }, []);
    
    return (
      <div 
        ref={containerRef}
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        style={{ zIndex: 0 }}
      />
    );
  };

  // 3D Model Component with Multiple Shapes
  const RotatingModel = () => {
    const groupRef = useRef();
    const animationRef = useRef();
    
    useEffect(() => {
      const animate = () => {
        if (groupRef.current) {
          groupRef.current.rotation.y += 0.01;
          groupRef.current.rotation.x += 0.005;
        }
        animationRef.current = requestAnimationFrame(animate);
      };
      animate();
      
      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
      };
    }, []);

    return (
      <group ref={groupRef} scale={0.85}>
        {/* Main sphere */}
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshStandardMaterial 
            color="#06B6D4" 
            emissive="#06B6D4" 
            emissiveIntensity={0.3}
            transparent
            opacity={0.8}
          />
        </mesh>
        
        {/* Inner sphere */}
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.7, 12, 12]} />
          <meshStandardMaterial 
            color="#0891B2" 
            emissive="#0891B2" 
            emissiveIntensity={0.5}
            transparent
            opacity={0.9}
          />
        </mesh>
        
        {/* Orbiting rings */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <ringGeometry args={[1.2, 1.4, 16]} />
          <meshStandardMaterial 
            color="#0EA5E9" 
            emissive="#0EA5E9" 
            emissiveIntensity={0.4}
            transparent
            opacity={0.6}
            side={2}
          />
        </mesh>
        
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0]}>
          <ringGeometry args={[1.2, 1.4, 16]} />
          <meshStandardMaterial 
            color="#0EA5E9" 
            emissive="#0EA5E9" 
            emissiveIntensity={0.4}
            transparent
            opacity={0.6}
            side={2}
          />
        </mesh>
        
        {/* Floating particles - restored interaction distance */}
        {[...Array(6)].map((_, i) => (
          <mesh 
            key={i}
            position={[
              Math.cos(i * Math.PI / 3) * 1.8,
              Math.sin(i * Math.PI / 3) * 1.8,
              0
            ]}
          >
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshStandardMaterial 
              color="#38BDF8" 
              emissive="#38BDF8" 
              emissiveIntensity={1}
            />
          </mesh>
        ))}
      </group>
    );
  };

  return (
    <div className="bg-slate-900 text-gray-200 flex h-screen overflow-hidden relative">
      {/* Floating Particles Background */}
      <FloatingParticles />
      
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: 'tween', duration: 0.15 }}
                         className="bg-slate-800 text-gray-100 w-64 lg:w-72 space-y-6 py-7 px-2 transition duration-300 ease-in-out border-r border-slate-700 z-20"
          >
            <div className="flex items-center justify-between px-4">
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                href="#"
                className="text-white flex items-center space-x-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                  <path d="M12 8v4l2 1"></path>
                </svg>
                <span className="text-2xl font-bold">SafeTrace</span>
              </motion.a>
              <motion.button
                whileHover={{ scale: 1.05, rotate: 180 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSidebarOpen(false)}
                transition={{ 
                  type: 'spring', 
                  stiffness: 300, 
                  damping: 20,
                  duration: 0.2 
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </motion.button>
            </div>

            <div className="px-4">
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 4px 8px rgba(0, 255, 255, 0.2)' }}
                whileTap={{ scale: 0.95 }}
                onClick={startNewChat}
                className="w-full flex items-center justify-center bg-cyan-500 hover:bg-cyan-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-300 ease-in-out shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 w-5 h-5">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                New Chat
              </motion.button>
            </div>

            <nav className="flex-1 px-4 overflow-y-auto" style={{ height: 'calc(100% - 120px)' }}>
              <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Chat History</p>
              {conversations.length > 0 ? (
                <div className="space-y-2">
                  {conversations.map((conversation, index) => (
                    <motion.div
                      key={conversation.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.02, backgroundColor: '#1F2937' }}
                      onClick={() => loadConversation(conversation.id)}
                      className={`flex items-center space-x-3 text-gray-300 hover:bg-slate-700 hover:text-white p-2 rounded-md transition duration-200 cursor-pointer group ${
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
                      <motion.button
                        whileHover={{ scale: 1.1, color: '#EF4444' }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => deleteConversation(conversation.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-400 transition-all duration-200 p-1 rounded"
                        title="Delete conversation"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3,6 5,6 21,6"></polyline>
                          <path d="M19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"></path>
                        </svg>
                      </motion.button>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-gray-500 text-sm"
                >
                  No conversations yet
                </motion.div>
              )}
            </nav>
          </motion.aside>
        )}
      </AnimatePresence>

             {/* Main Content */}
       <div className="flex-1 flex flex-col relative z-10">
                          <motion.header
           initial={{ y: -50, opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           transition={{ type: 'spring', stiffness: 100 }}
           className="relative flex items-center justify-between p-4 bg-gradient-to-r from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-xl border-b border-cyan-500/20 shadow-2xl"
         >
           <div className="flex items-center space-x-3">
             {!sidebarOpen && (
               <motion.button
                 whileHover={{ scale: 1.05, rotate: 90, boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)' }}
                 whileTap={{ scale: 0.95 }}
                 onClick={() => setSidebarOpen(true)}
                 transition={{ 
                   type: 'spring', 
                   stiffness: 300, 
                   damping: 20,
                   duration: 0.2 
                 }}
                 className="text-cyan-400 hover:text-cyan-300 transition-all duration-200 p-1.5 rounded-lg hover:bg-cyan-500/10"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                   <line x1="3" y1="6" x2="21" y2="6"></line>
                   <line x1="3" y1="12" x2="21" y2="12"></line>
                   <line x1="3" y1="18" x2="21" y2="18"></line>
                 </svg>
               </motion.button>
             )}
             <div className="flex items-center space-x-2">
               <motion.div
                 whileHover={{ scale: 1.05, rotate: 360 }}
                 transition={{ duration: 0.3 }}
                 className="p-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full shadow-lg"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                   <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                   <path d="M12 8v4l2 1"></path>
                 </svg>
               </motion.div>
               <div className="hidden sm:block">
                 <h1 className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                   SafeTrace Chat
                 </h1>
                 <p className="text-xs text-gray-400">AI-Powered Conversations</p>
               </div>
             </div>
           </div>
           
           <motion.div
             initial={{ scale: 0.8, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             transition={{ delay: 0.2 }}
             className="absolute left-1/2 transform -translate-x-1/2 hidden md:block z-10"
           >
             <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-slate-800/50 rounded-full border border-cyan-500/20">
               <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse"></div>
               <span className="text-xs text-cyan-300 font-medium">Live Chat</span>
             </div>
           </motion.div>
           
           <div className="flex items-center space-x-2 relative profile-dropdown">
             {!isLoggedIn ? (
               <div className="flex space-x-2">
                 <motion.div 
                   whileHover={{ scale: 1.05, y: -2 }} 
                   whileTap={{ scale: 0.95 }}
                   className="relative group"
                 >
                   <Link
                     to="/login"
                     className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium rounded-lg text-sm transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 border border-blue-400/30"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5">
                       <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                       <polyline points="10,17 15,12 10,7"></polyline>
                       <line x1="15" y1="12" x2="3" y2="12"></line>
                     </svg>
                     Login
                   </Link>
                   <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-blue-600 group-hover:w-full transition-all duration-300"></div>
                 </motion.div>
                 
                 <motion.div 
                   whileHover={{ scale: 1.05, y: -2 }} 
                   whileTap={{ scale: 0.95 }}
                   className="relative group"
                 >
                   <Link
                     to="/signup"
                     className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-medium rounded-lg text-sm transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 border border-emerald-400/30"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5">
                       <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                       <circle cx="9" cy="7" r="4"></circle>
                       <path d="m22 21-2-2"></path>
                       <path d="M16 16l4 4 4-4"></path>
                     </svg>
                     Sign Up
                   </Link>
                   <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-emerald-400 to-emerald-600 group-hover:w-full transition-all duration-300"></div>
                 </motion.div>
               </div>
             ) : (
                            <motion.button
               whileHover={{ scale: 1.1, boxShadow: '0 8px 25px rgba(6, 182, 212, 0.3)' }}
               whileTap={{ scale: 0.95 }}
               transition={{ duration: 0.2 }}
               onClick={() => setShowProfile(true)}
               className="relative p-2 text-cyan-400 hover:text-cyan-300 transition-all duration-300 rounded-full hover:bg-cyan-500/10 border border-cyan-500/20"
             >
               <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                 <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                 <circle cx="12" cy="7" r="4"></circle>
               </svg>
               <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-cyan-400 rounded-full animate-pulse"></div>
             </motion.button>
           )}
           </div>
         </motion.header>

                 {/* Centered Chat Container */}
         <div className="flex-1 flex flex-col items-center w-full overflow-y-auto">
           <main className={`w-full flex-grow flex flex-col justify-center px-4 md:px-6 transition-all duration-300 mx-auto ${sidebarOpen ? 'max-w-4xl' : 'max-w-6xl'}`}>
            <AnimatePresence>
              {messages.length === 0 && currentConversationId === null ? (
                                 <motion.div
                   initial={{ opacity: 0, scale: 0.8 }}
                   animate={{ opacity: 1, scale: 1 }}
                   exit={{ opacity: 0, scale: 0.8 }}
                   transition={{ type: 'spring', stiffness: 100 }}
                   className="flex justify-center items-center h-full w-full"
                 >
                   <Suspense fallback={
                     <div className="flex items-center justify-center h-full">
                       <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-cyan-500"></div>
                     </div>
                   }>
                     <div className="w-full flex justify-center items-center">
                       <Canvas 
                         style={{ height: '350px', width: '100%', maxWidth: sidebarOpen ? '500px' : '700px', margin: '0 auto' }} 
                         camera={{ position: [0, 0, 4], fov: 60 }}
                         gl={{ 
                           antialias: true,
                           alpha: true,
                           powerPreference: "high-performance",
                           failIfMajorPerformanceCaveat: false,
                           preserveDrawingBuffer: false
                         }}
                         onCreated={({ gl, camera }) => {
                           gl.setClearColor(0x000000, 0);
                           // Set camera to fit the model better
                           camera.position.set(0, 0, 4);
                           camera.lookAt(0, 0, 0);
                         }}
                       >
                         <ambientLight intensity={0.6} />
                         <pointLight position={[5, 5, 5]} intensity={0.8} />
                         <RotatingModel />
                         <OrbitControls 
                           enablePan={false} 
                           enableZoom={false} 
                           autoRotate 
                           autoRotateSpeed={1.5}
                           minPolarAngle={Math.PI / 3}
                           maxPolarAngle={Math.PI / 1.5}
                         />
                       </Canvas>
                     </div>
                   </Suspense>
                 </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ type: 'spring', stiffness: 100 }}
                  className="flex flex-col justify-end flex-grow"
                >
                  {messages.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 100 }}
                      className="flex items-start gap-3 my-4"
                    >
                      <motion.div
                        whileHover={{ scale: 1.1, rotate: 360 }}
                        transition={{ duration: 0.3 }}
                        className="bg-slate-800 p-2 rounded-full"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400 w-6 h-6">
                          <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                          <path d="M12 8v4l2 1"></path>
                        </svg>
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-slate-800 p-4 rounded-lg rounded-tl-none shadow-md max-w-lg"
                      >
                        <p className="text-gray-200">Hello! How can I assist you today?</p>
                        {!isLoggedIn && (
                          <p className="text-sm text-cyan-400 mt-2">
                            You can view the chat, but you'll need to login to send messages.
                          </p>
                        )}
                      </motion.div>
                    </motion.div>
                  ) : (
                    messages.map((msg, index) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ type: 'spring', stiffness: 100, delay: index * 0.1 }}
                        className="space-y-4"
                      >
                        <div className="flex items-start gap-3 justify-end">
                          <motion.div
                            whileHover={{ scale: 1.02, boxShadow: '0 4px 8px rgba(0, 255, 255, 0.2)' }}
                            className="bg-cyan-800 p-4 rounded-lg rounded-br-none shadow-md max-w-lg"
                          >
                            <p className="text-white">{msg.text}</p>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-cyan-200">{msg.timestamp}</p>
                            </div>
                          </motion.div>
                          <motion.div
                            whileHover={{ scale: 1.1, rotate: 360 }}
                            transition={{ duration: 0.3 }}
                            className="bg-slate-800 p-2 rounded-full"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400 w-6 h-6">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                              <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                          </motion.div>
                        </div>
                        <div className="flex items-start gap-3">
                          <motion.div
                            whileHover={{ scale: 1.1, rotate: 360 }}
                            transition={{ duration: 0.3 }}
                            className="bg-slate-800 p-2 rounded-full"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400 w-6 h-6">
                              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                              <path d="M12 8v4l2 1"></path>
                            </svg>
                          </motion.div>
                          <motion.div
                            whileHover={{ scale: 1.02, boxShadow: '0 4px 8px rgba(0, 255, 255, 0.2)' }}
                            className={`p-4 rounded-lg rounded-tl-none shadow-md max-w-lg ${
                              msg.toxicityCheck?.blocked ? 'bg-red-900/50 border border-red-500/30' : 'bg-slate-800'
                            }`}
                          >
                            <p className={`${msg.toxicityCheck?.blocked ? 'text-red-200' : 'text-gray-200'}`}>
                              {msg.response}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-gray-500">{msg.timestamp}</p>
                            </div>
                          </motion.div>
                        </div>
                      </motion.div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          <AnimatePresence>
            {accountDeactivated && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ type: 'spring', stiffness: 100 }}
                className="px-4 py-3 bg-red-900/50 border-t border-red-700"
              >
                <div className="flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-300 mr-2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                  <p className="text-red-300 text-sm font-medium">Your account has been deactivated due to multiple violations of our safety guidelines.</p>
                </div>
              </motion.div>
            )}
            
            {userStatus && userStatus.highRiskCount > 0 && userStatus.highRiskCount < 5 && showWarning && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                transition={{ 
                  type: 'spring', 
                  stiffness: 100,
                  exit: { duration: 0.3, ease: 'easeInOut' }
                }}
                className={`px-4 py-2 border-t ${
                  userStatus.highRiskCount >= 3 ? 'bg-red-900/50 border-red-700' : 'bg-yellow-900/50 border-yellow-700'
                }`}
              >
                <div className="flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`mr-2 ${
                    userStatus.highRiskCount >= 3 ? 'text-red-300' : 'text-yellow-300'
                  }`}>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  <p className={`text-sm font-medium ${
                    userStatus.highRiskCount >= 3 ? 'text-red-300' : 'text-yellow-300'
                  }`}>
                    Warning: You have {userStatus.highRiskCount} violation(s). {userStatus.highRiskCount >= 3 ? 'Your account will be deactivated after 2 more violations.' : 'Please ensure your messages are appropriate.'}
                  </p>
                </div>
              </motion.div>
            )}
            
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ type: 'spring', stiffness: 100 }}
                className="px-4 py-2 bg-red-900/50 border-t border-red-700"
              >
                <div className="flex items-center justify-between">
                  <p className="text-red-300 text-sm">{error}</p>
                  {!isLoggedIn && (
                    <div className="flex space-x-2">
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Link
                          to="/login"
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                        >
                          Login
                        </Link>
                      </motion.div>
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Link
                          to="/signup"
                          className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm transition-colors"
                        >
                          Sign Up
                        </Link>
                      </motion.div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.footer
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 100 }}
            className="w-full p-4 md:p-6 bg-slate-900"
          >
            <div className="max-w-3xl mx-auto">
              <form onSubmit={handleSendMessage} className="relative">
                <motion.textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={isLoggedIn ? "Type your message here..." : "Type your message (login required to send)..."}
                  className="w-full bg-slate-800 border-2 border-cyan-500/50 rounded-xl p-5 pr-28 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent transition duration-300 resize-none shadow-sm"
                  rows="1"
                  disabled={loading}
                  whileFocus={{ scale: 1.02, boxShadow: '0 4px 8px rgba(0, 255, 255, 0.2)' }}
                />
                
                {/* Microphone Button */}
                <div className="absolute right-16 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center">
                  <motion.button
                    type="button"
                    onClick={handleMicClick}
                    disabled={loading || !isLoggedIn}
                    whileHover={{ scale: 1.1, boxShadow: '0 4px 8px rgba(0, 255, 255, 0.2)' }}
                    whileTap={{ scale: 0.9 }}
                    className={`flex items-center justify-center p-2 rounded-lg text-white transition-colors duration-300 ${
                      isListening 
                        ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                        : 'bg-slate-600 hover:bg-slate-700'
                    } disabled:bg-slate-600 disabled:cursor-not-allowed`}
                  >
                    {isListening ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                        <rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                        <line x1="12" y1="19" x2="12" y2="23"></line>
                        <line x1="8" y1="23" x2="16" y2="23"></line>
                      </svg>
                    )}
                  </motion.button>
                </div>

                {/* Send Button */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center">
                  <motion.button
                    type="submit"
                    disabled={!message.trim() || loading}
                    whileHover={{ scale: 1.1, boxShadow: '0 4px 8px rgba(0, 255, 255, 0.2)' }}
                    whileTap={{ scale: 0.9 }}
                    className="flex items-center justify-center p-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 rounded-lg text-white transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed"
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
                  </motion.button>
                </div>
              </form>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-xs text-center text-slate-500 mt-2"
              >
                SafeTrace can make mistakes. Consider checking important information.
              </motion.p>
            </div>
          </motion.footer>
        </div>
      </div>
      
      {/* Countdown Timer for Auto-logout */}
      {showCountdown && (
        <CountdownTimer
          initialSeconds={7}
          onComplete={() => {
            setShowCountdown(false);
            logout();
          }}
          onCancel={() => {
            setShowCountdown(false);
          }}
        />
      )}

      {/* User Profile Panel */}
      <UserProfile 
        isOpen={showProfile} 
        onClose={() => setShowProfile(false)} 
      />
    </div>
  );
};

export default ChatInterface;