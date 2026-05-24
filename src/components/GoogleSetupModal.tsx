import React, { useState } from 'react';
import { X, Copy, Check, ExternalLink, Key, Disc3 } from 'lucide-react';
import { motion } from 'motion/react';

interface GoogleSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GoogleSetupModal({ isOpen, onClose }: GoogleSetupModalProps) {
  const [copiedDev, setCopiedDev] = useState(false);
  const [copiedProd, setCopiedProd] = useState(false);

  if (!isOpen) return null;

  // Exact callback URLs
  const devCallback = `${window.location.origin}/api/auth/google/callback`;
  const prodCallback = `https://referlyhub.vercel.app/api/auth/google/callback`;

  const copyToClipboard = (text: string, setter: (val: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Top Gradient Banner */}
        <div className="h-1.5 bg-gradient-to-r from-blue-500 via-indigo-600 to-emerald-500" />

        {/* Header */}
        <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Google Sign-In Configuration Guard
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Set up real Google credentials for Referly Hub
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-405 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close configuration modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[calc(90vh-140px)] select-text">
          <div className="p-3.5 bg-blue-50/50 dark:bg-blue-500/10 rounded-xl border border-blue-100/50 dark:border-blue-550/10">
            <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed font-sans">
              <strong>Google authentication guard active:</strong> Setting up real Google Sign-In connects your system directly to official authorization servers. Follow the quick guide below to configure your chosen backend!
            </p>
          </div>

          <div className="space-y-5">
            {/* Supabase Section */}
            <div className="p-4 bg-emerald-50/20 dark:bg-emerald-950/20 rounded-xl border border-emerald-100/25 dark:border-emerald-900/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-705 dark:text-emerald-400 font-bold text-xs font-mono uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Option A: Configure with Supabase Auth (Active)
              </div>
              <p className="text-[11px] text-slate-505 dark:text-slate-400 leading-relaxed">
                Since Referly Hub is connected to Supabase, we can use Supabase to broker secure Google logins natively!
              </p>
              <div className="space-y-2.5 text-xs">
                <div className="flex gap-2">
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">1.</span>
                  <p className="text-[11px] text-slate-650 dark:text-slate-350">
                    Go to <strong>Supabase Dashboard &gt; Authentication &gt; Providers &gt; Google</strong>.
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">2.</span>
                  <div className="space-y-1.5 w-full">
                    <p className="text-[11px] text-slate-650 dark:text-slate-350 leading-relaxed">
                      Copy the <strong>Redirect URI</strong> from Supabase and paste it into Google Cloud Console under <strong>Authorized redirect URIs</strong>:
                    </p>
                    <div className="flex items-center gap-1.5 p-1 px-2 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-900 rounded-lg">
                      <code className="text-[10px] font-mono text-slate-700 dark:text-slate-300 truncate w-full select-all">
                        https://pjozemrdezwfmpywtblv.supabase.co/auth/v1/callback
                      </code>
                      <button
                        onClick={() => copyToClipboard('https://pjozemrdezwfmpywtblv.supabase.co/auth/v1/callback', setCopiedDev)}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-850 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0 cursor-pointer"
                        title="Copy Supabase Redirect URL"
                      >
                        {copiedDev ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">3.</span>
                  <p className="text-[11px] text-slate-650 dark:text-slate-350 leading-relaxed">
                    Paste your Google <strong>Client ID</strong> and <strong>Client Secret</strong> into the Supabase Google Provider panel, and hit <strong>Save</strong>. You are good to go!
                  </p>
                </div>
              </div>
            </div>

            {/* Alternative custom backend */}
            <div className="p-4 bg-slate-50/50 dark:bg-slate-950/30 rounded-xl border border-slate-150 dark:border-slate-850/80 space-y-3">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-bold text-xs font-mono uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-slate-400/60" />
                Option B: Configure with Self-Hosted Express Server API
              </div>
              <p className="text-[11px] text-slate-505 dark:text-slate-400 leading-relaxed">
                If you prefer using our customized standalone Express callback API, register these credentials instead:
              </p>
              <div className="space-y-2 text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 block">
                    Redirect callback URL
                  </span>
                  <div className="flex items-center gap-1.5 p-1 px-2 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-950 rounded-lg">
                    <code className="text-[10px] font-mono text-slate-700 dark:text-slate-300 truncate w-full select-all">
                      {prodCallback}
                    </code>
                    <button
                      onClick={() => copyToClipboard(prodCallback, setCopiedProd)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-850 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0 cursor-pointer"
                      title="Copy production redirect url"
                    >
                      {copiedProd ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-505 dark:text-slate-400 leading-relaxed">
                  Then declare <code className="bg-slate-105 dark:bg-slate-900 px-1 py-0.5 rounded text-amber-600 dark:text-amber-400 font-mono">GOOGLE_CLIENT_ID</code> and <code className="bg-slate-105 dark:bg-slate-900 px-1 py-0.5 rounded text-amber-600 dark:text-amber-400 font-mono">GOOGLE_CLIENT_SECRET</code> on your custom server environment variables!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-850 text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all hover:shadow cursor-pointer active:scale-98"
          >
            I understand, check again
          </button>
        </div>
      </motion.div>
    </div>
  );
}
