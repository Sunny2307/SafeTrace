import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const VerifyOtpPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOTP } = useAuth();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get email from navigation state or redirect to signup
  const email = location.state?.email;
  
  if (!email) {
    navigate('/signup');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      if (window.showToast) {
        window.showToast('Please enter a valid 6-digit OTP', 'error', 4000, 'top-right');
      }
      return;
    }

    setLoading(true);
    try {
      await verifyOTP(email, otp);
      
      // Show success toast
      if (window.showToast) {
        window.showToast('Email verified successfully! Welcome to SafeTrace.', 'success', 4000, 'top-right');
      }
      
      navigate('/');
    } catch (error) {
      const errorMessage = error.error || 'OTP verification failed';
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

        {/* Verification Info */}
        <div className="px-4">
          <div className="bg-slate-700 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-cyan-400 mb-2">Email Verification</h3>
            <p className="text-sm text-gray-300">
              Complete your registration by verifying your email address with the 6-digit code.
            </p>
          </div>
        </div>

        {/* Steps */}
        <nav className="flex-1 px-4">
          <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Verification Steps</p>
          <div className="space-y-3">
            <div className="flex items-center space-x-3 text-gray-300">
              <div className="bg-cyan-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">1</div>
              <span className="text-sm">Check your email</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <div className="bg-slate-600 text-gray-400 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">2</div>
              <span className="text-sm">Enter the 6-digit code</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <div className="bg-slate-600 text-gray-400 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">3</div>
              <span className="text-sm">Start chatting!</span>
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <header className="flex items-center justify-between p-4 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700">
          <div className="flex items-center">
            <span className="text-lg font-semibold">Email Verification</span>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => navigate('/signup')}
              className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Back to Signup
            </button>
          </div>
        </header>

        {/* Verification Form */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <div className="bg-slate-800 rounded-xl shadow-2xl p-6 border border-slate-700">
              <div className="text-center mb-8">
                <div className="bg-slate-700 p-3 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">Verify Your Email</h1>
                <p className="text-gray-400">Enter the verification code sent to your email</p>
              </div>
              
              <div className="text-center mb-6">
                <p className="text-gray-400">
                  We've sent a verification code to:
                </p>
                <p className="font-semibold text-cyan-400">{email}</p>
              </div>

              {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="otp" className="block text-sm font-medium text-gray-300 mb-2">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    id="otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full bg-slate-700 border-2 border-slate-600 rounded-lg p-3 text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-center text-lg tracking-widest font-mono"
                    placeholder="000000"
                    maxLength={6}
                    required
                  />
                  <p className="text-sm text-gray-500 mt-2 text-center">
                    Enter the 6-digit code sent to your email
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-semibold transition-colors duration-300 transform hover:scale-105"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Verifying...
                    </div>
                  ) : (
                    'Verify Email'
                  )}
                </button>
              </form>

              <div className="mt-8 text-center">
                <p className="text-gray-400">
                  Didn't receive the code?{' '}
                  <button 
                    onClick={() => navigate('/signup')}
                    className="text-cyan-400 hover:text-cyan-300 font-medium"
                  >
                    Try again
                  </button>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtpPage;
