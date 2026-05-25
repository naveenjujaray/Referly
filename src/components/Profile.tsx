import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Lock, Mail, AlertTriangle } from 'lucide-react';
import { useToast } from './ToastContainer';

interface ProfileProps {
  user: any;
  onSignOut: () => void;
}

export const Profile: React.FC<ProfileProps> = ({ user, onSignOut }) => {
  const { showToast } = useToast();
  const [name, setName] = useState(user?.displayName || '');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [nameError, setNameError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Password validation
  const hasMinLength = newPassword.length >= 8;
  const hasUpperCase = /[A-Z]/.test(newPassword);
  const hasLowerCase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
  const isPasswordValid = hasMinLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecial;
  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword;

  const handleUpdateName = async () => {
    setNameError('');
    if (!name.trim()) {
      setNameError('Name cannot be empty');
      return;
    }

    setIsUpdatingName(true);
    try {
      const token = localStorage.getItem('jwt') || localStorage.getItem('token');
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ name: name.trim() })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Failed to update name' }));
        throw new Error(data.error);
      }

      showToast('success', 'Name updated successfully');
      // Update local user object so navbar reflects changes immediately.
      // Wait, firebase auth might need a reload, or we can just hope state catches up.
      if (user) {
        user.displayName = name.trim();
      }
    } catch (err: any) {
      setNameError(err.message || 'An error occurred');
    } finally {
      setIsUpdatingName(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!isPasswordValid || !passwordsMatch || !currentPassword) return;

    setIsUpdatingPassword(true);
    try {
      const token = localStorage.getItem('jwt') || localStorage.getItem('token');
      const res = await fetch('/api/user/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const data = await res.json().catch(() => ({ error: 'Failed to update password' }));
      if (!res.ok) throw new Error(data.error);

      showToast('success', 'Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast('error', err.message || 'An error occurred');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Please enter your current password');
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

      const data = await res.json().catch(() => ({ error: 'Failed to delete account' }));
      if (!res.ok) throw new Error(data.error);

      setIsDeleteModalOpen(false);
      onSignOut();
      alert("Your account has been deleted successfully.");
    } catch (err: any) {
      setDeleteError(err.message || 'An error occurred');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile Settings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage your account settings and preferences.</p>
        </div>

        {/* Basic Info */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-500" /> Basic Information
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Display Name</label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setNameError('');
                    }}
                    className={`flex-1 h-11 px-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border transition-all ${
                      nameError ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 dark:border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
                    } text-slate-800 dark:text-slate-100`}
                  />
                  <button
                    onClick={handleUpdateName}
                    disabled={isUpdatingName || !name.trim()}
                    className="px-5 h-11 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isUpdatingName ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
                {nameError && <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">{nameError}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full h-11 pl-11 pr-4 bg-slate-100 dark:bg-slate-800 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Lock className="w-5 h-5 text-amber-500" /> Password Settings
            </h2>

            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100 transition-all font-sans"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100 transition-all font-sans"
                />
                
                {/* Validation list */}
                 <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-medium p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className={hasMinLength ? "text-green-600 dark:text-green-400" : "text-slate-500"}>✓ 8+ characters</span>
                  <span className={hasUpperCase ? "text-green-600 dark:text-green-400" : "text-slate-500"}>✓ Uppercase</span>
                  <span className={hasLowerCase ? "text-green-600 dark:text-green-400" : "text-slate-500"}>✓ Lowercase</span>
                  <span className={hasNumber ? "text-green-600 dark:text-green-400" : "text-slate-500"}>✓ Number</span>
                  <span className={hasSpecial ? "text-green-600 dark:text-green-400" : "text-slate-500"}>✓ Special character</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full h-11 px-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border transition-all font-sans text-slate-800 dark:text-slate-100 ${
                    confirmPassword
                      ? passwordsMatch
                        ? 'border-green-500 focus:ring-green-500/20'
                        : 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-200 dark:border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
              </div>

              <button
                onClick={handleUpdatePassword}
                disabled={!isPasswordValid || !passwordsMatch || !currentPassword || isUpdatingPassword}
                className="mt-4 px-6 h-11 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm disabled:opacity-50 transition-colors cursor-pointer w-full sm:w-auto"
              >
                {isUpdatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-red-50/50 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/30 shadow-sm overflow-hidden">
          <div className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> Danger Zone
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="px-6 h-11 text-sm font-bold text-red-600 border border-red-200 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-900/20 rounded-xl transition-colors cursor-pointer"
            >
              Delete Account
            </button>
          </div>
        </div>
      </motion.div>

      {/* Delete Modal */}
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
    </div>
  );
};
