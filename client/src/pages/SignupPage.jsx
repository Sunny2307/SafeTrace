import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SignupPage = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.name || !formData.email || !formData.password) {
      setError('All fields are required');
      if (window.showToast) {
        window.showToast('All fields are required', 'error', 4000, 'top-right');
      }
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      if (window.showToast) {
        window.showToast('Password must be at least 6 characters', 'error', 4000, 'top-right');
      }
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      if (window.showToast) {
        window.showToast('Passwords do not match', 'error', 4000, 'top-right');
      }
      return;
    }

    setLoading(true);
    try {
      await signup(formData.name, formData.email, formData.password);
      
      // Show success toast
      if (window.showToast) {
        window.showToast('Account created successfully! Please verify your email.', 'success', 4000, 'top-right');
      }
      
      navigate('/verify-otp', { 
        state: { email: formData.email } 
      });
    } catch (error) {
      const errorMessage = error.error || 'Signup failed';
      setError(errorMessage);
      if (window.showToast) {
        window.showToast(errorMessage, 'error', 5000, 'top-right');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 text-gray-200 min-h-screen flex">
      {/* Sidebar - Hidden on mobile, visible on larger screens */}
      <aside className="hidden lg:block bg-slate-800 text-gray-100 w-72 space-y-6 py-7 px-2 border-r border-slate-700">
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-4">
          <a href="#" className="text-white flex items-center space-x-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <path d="M12 8v4l2 1"></path>
            </svg>
            <span className="text-2xl font-bold">SafeTrace</span>
          </a>
        </div>

        {/* Welcome Message */}
        <div className="px-4">
          <div className="bg-slate-700 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-cyan-400 mb-2">Join SafeTrace!</h3>
            <p className="text-sm text-gray-300">
              Create your account to start chatting with AI and save your conversation history.
            </p>
          </div>
        </div>

        {/* Benefits */}
        <nav className="flex-1 px-4">
          <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Benefits</p>
          <div className="space-y-3">
            <div className="flex items-center space-x-3 text-gray-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              <span className="text-sm">Unlimited AI Conversations</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                <path d="M12 8v4l2 1"></path>
              </svg>
              <span className="text-sm">Persistent Chat History</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span className="text-sm">Secure & Private</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
              </svg>
              <span className="text-sm">Email Verification</span>
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <header className="flex items-center justify-between p-4 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700">
          <div className="flex items-center">
            <span className="text-lg font-semibold">Create SafeTrace Account</span>
          </div>
          <div className="flex items-center space-x-2">
            <Link
              to="/login"
              className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Sign In
            </Link>
          </div>
        </header>

        {/* Signup Form */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-sm">
            <div className="bg-slate-800 rounded-xl shadow-2xl p-4 border border-slate-700">
              <div className="text-center mb-6">
                <div className="bg-slate-700 p-2 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="m22 21-2-2"></path>
                    <path d="M16 16l2 2"></path>
                  </svg>
                </div>
                <h1 className="text-xl font-bold text-white mb-1">Create Account</h1>
                <p className="text-gray-400 text-sm">Join SafeTrace and start chatting with AI</p>
              </div>
              
              {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6">
                  {error}
                </div>
              )}

                             <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full bg-slate-700 border-2 border-slate-600 rounded-lg p-3 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition duration-300"
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-slate-700 border-2 border-slate-600 rounded-lg p-3 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition duration-300"
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                    Password
                  </label>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-slate-700 border-2 border-slate-600 rounded-lg p-3 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition duration-300"
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full bg-slate-700 border-2 border-slate-600 rounded-lg p-3 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition duration-300"
                    placeholder="Confirm your password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-semibold transition-colors duration-300 transform hover:scale-105"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating Account...
                    </div>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>

                             <div className="mt-6 text-center">
                 <p className="text-gray-400 text-sm">
                   Already have an account?{' '}
                   <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-medium">
                     Sign in here
                   </Link>
                 </p>
               </div>

               <div className="mt-4 p-3 bg-slate-700/50 border border-slate-600 rounded-lg">
                 <p className="text-xs text-cyan-300">
                   <strong>Note:</strong> You'll receive a verification code via email to complete your registration.
                 </p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
