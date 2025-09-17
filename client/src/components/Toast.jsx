import { useState, useEffect } from 'react';

const Toast = ({ message, type = 'info', duration = 5000, onClose, position = 'top-right' }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onClose(), 300); // Wait for animation to complete
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getToastStyles = () => {
    const baseStyles = "fixed z-50 p-4 rounded-lg shadow-xl transition-all duration-300 transform border";
    
    const typeStyles = {
      success: "bg-slate-800 text-cyan-400 border-cyan-500/50 shadow-cyan-500/20",
      error: "bg-slate-800 text-red-400 border-red-500/50 shadow-red-500/20",
      warning: "bg-slate-800 text-yellow-400 border-yellow-500/50 shadow-yellow-500/20",
      info: "bg-slate-800 text-blue-400 border-blue-500/50 shadow-blue-500/20"
    };

    const positionStyles = {
      'top-right': "top-4 right-4",
      'top-left': "top-4 left-4",
      'bottom-right': "bottom-4 right-4",
      'bottom-left': "bottom-4 left-4",
      'top-center': "top-4 left-1/2 transform -translate-x-1/2"
    };

    return `${baseStyles} ${typeStyles[type]} ${positionStyles[position]} ${
      isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
    }`;
  };

  return (
    <div className={getToastStyles()}>
      <div className="flex items-center space-x-2">
        <span className="font-medium">{message}</span>
        <button
          onClick={() => {
            setIsVisible(false);
            setTimeout(() => onClose(), 300);
          }}
          className="ml-2 text-gray-400 hover:text-gray-200 transition-colors"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default Toast;
