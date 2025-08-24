import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';

const Header = () => {
  const { isLoggedIn, logout, user } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 100 }}
      className="bg-blue-600 text-white shadow-lg"
    >
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link to="/" className="text-2xl font-bold hover:text-blue-200 transition-colors">
              SafeTrace Chat
            </Link>
          </motion.div>
          
          <nav className="flex items-center space-x-4">
            {isLoggedIn ? (
              <>
                <motion.span
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-blue-100"
                >
                  Welcome, {user?.name}!
                </motion.span>
                {user?.role === 'admin' && (
                  <motion.div
                    whileHover={{ scale: 1.05, boxShadow: '0 4px 8px rgba(255, 255, 0, 0.2)' }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Link
                      to="/admin"
                      className="bg-yellow-500 hover:bg-yellow-600 text-black px-4 py-2 rounded-lg transition-colors"
                    >
                      Admin Dashboard
                    </Link>
                  </motion.div>
                )}
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 4px 8px rgba(255, 0, 0, 0.2)' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLogout}
                  className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition-colors"
                >
                  Logout
                </motion.button>
              </>
            ) : (
              <>
                <motion.div
                  whileHover={{ scale: 1.05, boxShadow: '0 4px 8px rgba(0, 0, 255, 0.2)' }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    to="/login"
                    className="bg-blue-500 hover:bg-blue-600 px-4 py-2 rounded-lg transition-colors"
                  >
                    Login
                  </Link>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05, boxShadow: '0 4px 8px rgba(0, 255, 0, 0.2)' }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    to="/signup"
                    className="bg-green-500 hover:bg-green-600 px-4 py-2 rounded-lg transition-colors"
                  >
                    Sign Up
                  </Link>
                </motion.div>
              </>
            )}
          </nav>
        </div>
      </div>
    </motion.header>
  );
};

export default Header;