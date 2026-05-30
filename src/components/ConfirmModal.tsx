import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  subtext: string;
  confirmText?: string;
  cancelText?: string;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  subtext,
  confirmText = 'Delete Permanently',
  cancelText = 'Cancel',
}) => {
  // Simple escape custom hook
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" id="confirm-modal-wrapper">
          {/* Backdrop Blur & Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-md transition-all"
            id="confirm-modal-backdrop"
          />

          {/* Modal Container */}
          <motion.div
            // Hardened shake on entry: translateX: [-10, 10, -5, 5, 0] to signal caution
            initial={{ opacity: 0, scale: 0.9, x: 0 }}
            animate={{
              opacity: 1,
              scale: 1,
              x: [0, -10, 8, -6, 4, 0],
              transition: {
                x: { duration: 0.45, ease: 'easeInOut' },
                opacity: { duration: 0.2 },
                scale: { duration: 0.25 },
              },
            }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            className="relative bg-white dark:bg-transparent dark:premium-glass-card backdrop-blur-xl rounded-[28px] w-full max-w-md p-8 overflow-hidden shadow-2xl border border-slate-100 dark:border-white/5 z-10"
            id="confirm-modal-card"
          >
            {/* Header X button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-lg cursor-pointer"
              aria-label="Close modal"
              id="confirm-modal-close-btn"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Warning Content */}
            <div className="flex flex-col items-center text-center mt-2">
              <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center mb-4 border border-amber-200 dark:border-amber-500/20">
                <AlertTriangle className="w-6 h-6 text-amber-500 animate-pulse" />
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2 leading-snug">
                {title}
              </h3>
              
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                {subtext}
              </p>
            </div>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row-reverse gap-2 sm:gap-3">
              <button
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-98 text-white font-medium text-sm transition-all shadow-md hover:shadow-red-500/20 cursor-pointer"
                id="confirm-modal-confirm-action"
              >
                {confirmText}
              </button>
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-98 text-slate-700 dark:text-slate-300 font-medium text-sm transition-all cursor-pointer"
                id="confirm-modal-cancel-action"
              >
                {cancelText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
