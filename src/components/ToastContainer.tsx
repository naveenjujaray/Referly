import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle, AlertTriangle, Info as InfoIcon } from 'lucide-react';
import { Toast } from '../types';

interface ToastContextType {
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => {
      // Prevent duplicate messages
      if (prev.some(t => t.message === message)) {
        return prev;
      }
      // Keep max 3 visible
      const updated = [...prev, { id, type, message, duration: 3000 }];
      if (updated.length > 3) {
        return updated.slice(updated.length - 3);
      }
      return updated;
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none" id="toast-container">
        <AnimatePresence>
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onClose={() => dismissToast(toast.id)}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

const ToastItem: React.FC<{ toast: Toast; onClose: () => void }> = ({ toast, onClose }) => {
  const { type, message } = toast;
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000);

    const intervalTime = 30;
    const step = 100 / (3000 / intervalTime);
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(progressInterval);
          return 0;
        }
        return prev - step;
      });
    }, intervalTime);

    return () => {
      clearTimeout(timer);
      clearInterval(progressInterval);
    };
  }, [onClose]);

  const borderClass =
    type === 'success'
      ? 'border-l-4 border-l-[#22c55e]'
      : type === 'error'
      ? 'border-l-4 border-l-[#ef4444]'
      : 'border-l-4 border-l-[#3b82f6]';

  const icon =
    type === 'success' ? (
      <CheckCircle className="w-5 h-5 text-[#22c55e] mr-2 shrink-0" />
    ) : type === 'error' ? (
      <AlertTriangle className="w-5 h-5 text-[#ef4444] mr-2 shrink-0" />
    ) : (
      <InfoIcon className="w-5 h-5 text-[#3b82f6] mr-2 shrink-0" />
    );

  const barBg =
    type === 'success'
      ? 'bg-[#22c55e]'
      : type === 'error'
      ? 'bg-[#ef4444]'
      : 'bg-[#3b82f6]';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      className={`relative flex items-center justify-between p-4 rounded-lg shadow-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 ${borderClass} pointer-events-auto`}
      id={`toast-${toast.id}`}
    >
      <div className="flex items-center">
        {icon}
        <span className="text-sm font-medium pr-4">{message}</span>
      </div>
      <button
        onClick={onClose}
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
        aria-label="Close notification"
        id={`toast-close-${toast.id}`}
      >
        <X className="w-4 h-4" />
      </button>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-slate-100 dark:bg-slate-700/50 rounded-b-lg overflow-hidden">
        <div
          className={`h-full ${barBg} transition-all duration-[30ms] ease-linear`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  );
};
