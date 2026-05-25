import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, Sun, Moon, LogOut, ChevronDown, Award, Sparkles, FolderIcon, Database } from 'lucide-react';
import { AppView } from '../types';
import { ReferlyBrandIcon } from './ReferlyBrandIcon';

interface NavbarProps {
  currentView: AppView;
  setView: (view: AppView) => void;
  user: any; // User object from Firebase Auth
  isAdmin: boolean;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onSignOut: () => void;
  isSynced: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setView,
  user,
  isAdmin,
  isDarkMode,
  toggleDarkMode,
  onSignOut,
  isSynced,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Close drawer on resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNavClick = (view: AppView) => {
    setView(view);
    setIsDrawerOpen(false);
  };

  const getFirstName = () => {
    if (!user?.displayName) return 'User';
    return user.displayName.split(' ')[0];
  };

  const getProfileUrl = () => {
    return user?.photoURL || 'https://www.gravatar.com/avatar/?d=mp';
  };

  const linkActiveClasses = (view: AppView) => {
    return currentView === view
      ? 'text-[#2563eb] border-b-2 border-b-[#2563eb] font-bold'
      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 border-b-2 border-b-transparent font-medium';
  };

  const drawerLinkActiveClasses = (view: AppView) => {
    return currentView === view
      ? 'bg-blue-50 text-[#2563eb] dark:bg-slate-800/80 font-bold'
      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium';
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Please enter your password');
      return;
    }

    setIsDeleting(true);
    try {
      const token = localStorage.getItem('jwt') || localStorage.getItem('token');
      const res = await fetch('/api/user/delete-account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ password: deletePassword })
      });

      let data: any = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        data = { error: text || 'An error occurred' };
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete account');
      }

      setIsDeleteModalOpen(false);
      onSignOut();
      // Wait for sign out and trigger the success message handled via App.tsx logic/toast or simply alert it for simplicity if we don't have access to toast here
      alert("Your account has been deleted successfully.");
    } catch (err: any) {
      setDeleteError(err.message || 'An error occurred');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      {/* Desktop & Main Header */}
      <header className="sticky top-0 z-40 w-full bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 h-16 transition-colors shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          
          {/* Left panel logo / launcher */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Open sidebar menu"
              id="hamburger-drawer-toggle"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 pointer-events-none select-none">
              <ReferlyBrandIcon size={36} className="w-9 h-9" />
              <div className="flex flex-col">
                <span className="font-bold font-sans text-sm tracking-tight text-slate-900 dark:text-white leading-none font-sans">
                  Referly
                </span>
                <span className="text-[10px] font-mono font-medium text-slate-400 mt-0.5 leading-none">
                  Built for your next opportunity
                </span>
              </div>
            </div>
          </div>

          {/* Center navigation links: Desktop (>1024px) */}
          <nav className="hidden lg:flex items-center h-full gap-6">
            <button
              onClick={() => handleNavClick('dashboard')}
              className={`h-full px-2 pt-1 flex items-center justify-center text-sm transition-all cursor-pointer ${linkActiveClasses('dashboard')}`}
              id="nav-tab-dashboard"
            >
              Directory
            </button>
            <button
              onClick={() => handleNavClick('export')}
              className={`h-full px-2 pt-1 flex items-center justify-center text-sm transition-all cursor-pointer ${linkActiveClasses('export')}`}
              id="nav-tab-export"
            >
              Export
            </button>

            {/* Admin only Navbar button */}
            {isAdmin && (
              <>
                <button
                  onClick={() => handleNavClick('admin')}
                  className={`h-full px-2 pt-1 flex items-center justify-center text-sm transition-all cursor-pointer ${linkActiveClasses('admin')}`}
                  id="nav-tab-admin-portal"
                >
                  Admin Portal
                </button>
                <button
                  onClick={() => handleNavClick('admin-activity')}
                  className={`h-full px-2 pt-1 flex items-center justify-center text-sm transition-all cursor-pointer ${linkActiveClasses('admin-activity')}`}
                  id="nav-tab-admin-activity"
                >
                  Activity Logs
                </button>
              </>
            )}
          </nav>

          {/* Right Area: Theme Toggle, Profile Chip */}
          <div className="flex items-center gap-3">
            {/* Sun / Moon Light/Dark toggle element */}
            <button
              onClick={toggleDarkMode}
              className="p-2 border border-slate-100 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle visual palette mode"
              id="theme-mode-toggle"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile Chip with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center gap-2 p-1 border border-slate-100 dark:border-slate-800 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer select-none"
                id="profile-dropdown-trigger"
              >
                <img
                  src={getProfileUrl()}
                  alt={user?.displayName || 'User profile'}
                  className="w-7 h-7 rounded-full object-cover border border-[#2563eb]/20"
                  referrerPolicy="no-referrer"
                />
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-300 pr-1 select-none">
                  {getFirstName()}
                </span>
                
                {/* Admin badge inside profile chip */}
                {isAdmin && (
                  <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#dbeafe] text-[#1d4ed8] border border-blue-200">
                    Admin
                  </span>
                )}
                
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              </button>

              <AnimatePresence>
                {isProfileDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30 opacity-0 cursor-default"
                      onClick={() => setIsProfileDropdownOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.95, transition: { duration: 0.15 } }}
                      className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/80 shadow-xl overflow-hidden z-40 py-1 text-slate-800 dark:text-slate-200"
                      id="profile-dropdown-content"
                    >
                      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700/80 text-xs flex flex-col gap-0.5">
                        <span className="font-bold truncate" id="profile-display-name">
                          {user?.displayName || 'Authenticated Member'}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 font-mono truncate" id="profile-display-email">
                          {user?.email}
                        </span>
                        {isAdmin && (
                          <span className="inline-flex self-start px-2 py-0.5 rounded text-[10px] font-bold bg-[#dbeafe] text-[#1d4ed8] border border-blue-200 dark:border-blue-900/30 mt-1">
                            Administrator
                          </span>
                        )}
                      </div>
                      
                      <button
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          setIsDeleteModalOpen(true);
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-750 flex items-center gap-2 transition-colors cursor-pointer"
                        id="navbar-delete-account"
                      >
                        Delete Account
                      </button>

                      <button
                        onClick={onSignOut}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-red-500 hover:bg-slate-50 dark:hover:bg-slate-750 flex items-center gap-2 transition-colors cursor-pointer"
                        id="navbar-sign-out-action"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation (<1024px) */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden overflow-hidden" id="mobile-drawer-portal">
            {/* Backdrop Blur Fade In */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-md"
              id="mobile-drawer-backdrop"
            />

            {/* Sliding Drawer Body */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="fixed inset-y-0 left-0 w-[280px] bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 shadow-2xl flex flex-col justify-between"
              id="mobile-drawer-container"
            >
              {/* Drawer Upper content */}
              <div>
                <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <ReferlyBrandIcon size={32} className="w-8 h-8" />
                    <div className="flex flex-col">
                      <span className="font-extrabold text-sm text-[#1e3a5f] dark:text-blue-400 leading-none">Referly</span>
                      <span className="text-[10px] font-mono font-medium text-slate-400 mt-0.5 leading-none">Built for your next opportunity</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border border-slate-100 dark:border-slate-800 rounded-lg cursor-pointer"
                    aria-label="Close menu drawer"
                    id="hamburger-close-drawer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="px-3 py-4 flex flex-col gap-1.5">
                  <button
                    onClick={() => handleNavClick('dashboard')}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all flex items-center gap-3 cursor-pointer ${drawerLinkActiveClasses('dashboard')}`}
                    id="mobile-nav-dashboard"
                  >
                    Directory
                  </button>
                  <button
                    onClick={() => handleNavClick('export')}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all flex items-center gap-3 cursor-pointer ${drawerLinkActiveClasses('export')}`}
                    id="mobile-nav-export"
                  >
                    Export
                  </button>

                  {/* Admin Only Portal (Mobile hamburger drawer option) */}
                  {isAdmin && (
                    <>
                      <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
                      <div className="px-4 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                        Security Controls
                      </div>
                      <button
                        onClick={() => handleNavClick('admin')}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all flex items-center gap-3 cursor-pointer ${drawerLinkActiveClasses('admin')}`}
                        id="mobile-nav-admin"
                      >
                        Admin Portal
                      </button>
                      <button
                        onClick={() => handleNavClick('admin-activity')}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all flex items-center gap-3 cursor-pointer ${drawerLinkActiveClasses('admin-activity')}`}
                        id="mobile-nav-admin-activity"
                      >
                        Activity Logs
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Drawer Lower settings */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                {/* Profile Overview short */}
                <div className="flex items-center gap-3 px-1">
                  <img
                    src={getProfileUrl()}
                    alt={user?.displayName || 'User profile'}
                    className="w-10 h-10 rounded-full object-cover border border-[#2563eb]/20"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                      {user?.displayName || 'Active Operator'}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500 font-mono truncate">
                      {user?.email}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={toggleDarkMode}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-650 dark:text-slate-350 border border-slate-200/55 dark:border-transparent cursor-pointer text-xs font-semibold"
                    id="mobile-drawer-darkmode"
                  >
                    {isDarkMode ? (
                      <>
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                        Light
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5" />
                        Dark
                      </>
                    )}
                  </button>

                  <button
                    onClick={onSignOut}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-red-200 dark:border-red-900/30 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer text-xs font-bold"
                    id="mobile-drawer-signout"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
                
                <button
                  onClick={() => {
                    setIsDrawerOpen(false);
                    setIsDeleteModalOpen(true);
                  }}
                  className="w-full mt-2 py-2 text-center text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-800 rounded-xl"
                  id="mobile-drawer-delete-account"
                >
                  Delete Account
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-xl overflow-hidden z-10 border border-slate-100 dark:border-slate-800"
            >
              <div className="p-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                  Delete your account?
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mb-6 leading-relaxed">
                  This action is permanent and cannot be undone. Your account, referrals, analytics, and earnings data will be permanently deleted.
                </p>

                <div className="mb-6">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    placeholder="Enter your password to confirm"
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value);
                      setDeleteError('');
                    }}
                    disabled={isDeleting}
                    className={`w-full h-11 px-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border transition-all font-sans ${
                      deleteError
                        ? 'border-red-500 text-red-500 dark:text-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : 'border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100'
                    }`}
                  />
                  {deleteError && (
                    <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">{deleteError}</p>
                  )}
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(false)}
                    disabled={isDeleting}
                    className="px-5 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer select-none"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={isDeleting}
                    className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer select-none"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Account'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
