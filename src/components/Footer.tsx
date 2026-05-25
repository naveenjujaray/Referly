import React from 'react';
import { AppView } from '../types';

interface FooterProps {
  setView: (view: AppView) => void;
}

export const Footer: React.FC<FooterProps> = ({ setView }) => {
  return (
    <footer className="w-full bg-transparent border-t border-slate-100 dark:border-slate-900 mt-auto pb-1 pt-8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo and Copyright */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-sans leading-none">
              &copy; 2026 Referly — <span className="text-slate-400 dark:text-slate-500 font-normal">Built for your next opportunity</span>
            </span>
          </div>

          {/* Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <button
              onClick={() => {
                setView('terms');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
            >
              Terms of Use
            </button>
            <button
              onClick={() => {
                setView('privacy');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => {
                setView('community-guidelines');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
            >
              Community Guidelines
            </button>
          </div>

        </div>

        {/* Small Disclaimer */}
        <div className="mt-3 text-center md:text-left border-t border-slate-100/60 dark:border-slate-900/40 pt-2">
          <p className="text-[11.5px] text-slate-400 dark:text-slate-500 leading-relaxed font-sans max-w-3xl">
            Referly is an independent professional networking platform and is not affiliated with, endorsed by, or in any way officially connected with employers, LinkedIn, Google, or any of their subsidiaries or affiliates.
          </p>
        </div>
      </div>
    </footer>
  );
};
