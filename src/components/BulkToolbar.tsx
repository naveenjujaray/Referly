import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertCircle, XSquare } from 'lucide-react';

interface BulkToolbarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  onBulkToggleActive: () => void;
  isAdmin: boolean;
}

export const BulkToolbar: React.FC<BulkToolbarProps> = ({
  selectedCount,
  onClearSelection,
  onBulkDelete,
  onBulkToggleActive,
  isAdmin,
}) => {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <div className="fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4" id="bulk-toolbar-portal">
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } }}
            exit={{ y: 100, opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
            className="flex items-center justify-between gap-4 px-6 py-4 rounded-2xl bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md shadow-2xl border border-slate-800 text-white w-full max-w-xl"
            id="bulk-toolbar-body"
          >
            {/* Left Section: Count Details */}
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#2563eb] text-white font-bold text-xs select-none">
                {selectedCount}
              </span>
              <p className="text-sm font-medium text-slate-100 font-sans">
                {selectedCount === 1 ? 'Contact' : 'Contacts'} Selected
              </p>
            </div>

            {/* Right Section: Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClearSelection}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer hover:bg-slate-800/40"
                id="bulk-toolbar-deselect"
              >
                <XSquare className="w-4 h-4" />
                Clear
              </button>

              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={onBulkToggleActive}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-semibold text-xs text-white transition-all transform active:scale-97 cursor-pointer hover:shadow-lg hover:shadow-indigo-600/20"
                    id="bulk-toolbar-toggle-active"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    Toggle Active
                  </button>
                  <button
                    type="button"
                    onClick={onBulkDelete}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 font-semibold text-xs text-white transition-all transform active:scale-97 cursor-pointer hover:shadow-lg hover:shadow-red-600/20"
                    id="bulk-toolbar-delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Selected
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
