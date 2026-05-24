import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Mail, Lock, Trash2, Check, AlertTriangle, Save } from 'lucide-react';
import { useToast } from './ToastContainer';

interface ProfilePageProps {
  user: any;
  onUpdateUser: (updatedUser: any) => void;
  onSignOut: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ user, onUpdateUser, onSignOut }) => {
  const { showToast } = useToast();

  // Name updates
  const [name, setName] = useState(user?.displayName || '');
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  // Password updates
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Password rules check
  const passwordRules = {
    length: newPassword.length >= 8,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
    number: /\d/.test(newPassword),
    special: /[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/-]/.test(newPassword)
  };
  const isNewPasswordValid = Object.values(passwordRules).every(Boolean);
  const passwordsMatch = !!newPassword && !!confirmNewPassword && newPassword === confirmNewPassword;

  // Account deletion
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Save name
  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      showToast('error', 'Name cannot be empty');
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
        body: JSON.stringify({ name: trimmedName })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update name');
      }

      showToast('success', 'Name updated successfully');
      onUpdateUser({
        ...user,
        displayName: trimmedName
      });
    } catch (err: any) {
      showToast('error', err.message || 'Error updating name');
    } finally {
      setIsUpdatingName(false);
    }
  };

  // Save password
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('error', 'Current password is required');
      return;
    }
    if (!isNewPasswordValid) {
      showToast('error', 'New password does not meet the requirements');
      return;
    }
    if (!passwordsMatch) {
      showToast('error', 'Passwords do not match');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const token = localStorage.getItem('jwt') || localStorage.getItem('token');
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update password');
      }

      showToast('success', 'Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      showToast('error', err.message || 'Error updating password');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Delete account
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
      alert("Your account has been deleted successfully.");
    } catch (err: any) {
      setDeleteError(err.message || 'An error occurred');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-4 py-6" id="profile-page-view">
      {/* Header card */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-sans tracking-tight">
          Account Settings
        </h2>
        <p className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider mt-1">
          Manage your Referly credentials and details
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Information card */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm flex flex-col justify-between h-full">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-[#2563eb]" />
              Basic Information
            </h3>
            
            <form onSubmit={handleSaveName} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 font-mono">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100 transition-all font-sans"
                    disabled={isUpdatingName}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 font-mono">
                  Email Address (Read-Only)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="email"
                    readOnly
                    value={user?.email || ''}
                    className="w-full h-11 pl-10 pr-4 bg-slate-100 dark:bg-slate-900/50 text-sm rounded-xl border border-slate-250 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-sans cursor-not-allowed select-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isUpdatingName || !name.trim() || name.trim() === user?.displayName}
                  className="w-full flex items-center justify-center gap-2 bg-[#2563eb] hover:bg-blue-700 text-white font-bold text-xs h-11 rounded-xl shadow-md hover:shadow-blue-500/20 active:scale-98 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {isUpdatingName ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Change Password Settings */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#2563eb]" />
            Security Settings
          </h3>

          <form onSubmit={handleSavePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Current Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100 transition-all font-sans animate-none"
                  disabled={isUpdatingPassword}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 font-mono">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100 transition-all font-sans animate-none"
                  disabled={isUpdatingPassword}
                />
              </div>

              {newPassword && (
                <div className="mt-2.5 px-1 text-[11px] space-y-1 text-slate-600 dark:text-slate-400 font-medium">
                  <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.length ? 'text-green-600 dark:text-green-400' : ''}`}>
                    <span className="w-3 inline-block">{passwordRules.length ? '✓' : '•'}</span> At least 8 characters
                  </div>
                  <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.uppercase ? 'text-green-600 dark:text-green-400' : ''}`}>
                    <span className="w-3 inline-block">{passwordRules.uppercase ? '✓' : '•'}</span> One uppercase letter
                  </div>
                  <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.lowercase ? 'text-green-600 dark:text-green-400' : ''}`}>
                    <span className="w-3 inline-block">{passwordRules.lowercase ? '✓' : '•'}</span> One lowercase letter
                  </div>
                  <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.number ? 'text-green-600 dark:text-green-400' : ''}`}>
                    <span className="w-3 inline-block">{passwordRules.number ? '✓' : '•'}</span> One number
                  </div>
                  <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.special ? 'text-green-600 dark:text-green-400' : ''}`}>
                    <span className="w-3 inline-block">{passwordRules.special ? '✓' : '•'}</span> One special character
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className={`w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border transition-all font-sans ${
                    confirmNewPassword && !passwordsMatch
                      ? 'border-red-500 text-red-500 dark:text-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                      : confirmNewPassword && passwordsMatch
                      ? 'border-green-500 text-green-700 dark:text-green-300 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                      : 'border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100'
                  }`}
                  disabled={isUpdatingPassword}
                />
              </div>
              {confirmNewPassword && (
                <p className={`mt-1.5 ml-1 text-xs font-semibold ${passwordsMatch ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                  {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdatingPassword || !currentPassword || !isNewPasswordValid || !passwordsMatch}
                className="w-full flex items-center justify-center gap-2 bg-[#2563eb] hover:bg-blue-700 text-white font-bold text-xs h-11 rounded-xl shadow-md hover:shadow-blue-500/20 active:scale-98 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {isUpdatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="p-6 bg-red-50/40 dark:bg-red-950/10 border border-red-100 dark:border-red-900/30 rounded-3xl shadow-sm">
        <h3 className="text-lg font-bold text-red-650 dark:text-red-400 mb-2 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Danger Zone
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 font-medium leading-relaxed">
          Irreversibly delete your account, including all personal contact contribution registers, referrals, score ratings, and earnings metrics.
        </p>
        <button
          onClick={() => setIsDeleteModalOpen(true)}
          className="px-5 py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-red-500/20 transition-all cursor-pointer flex items-center gap-2"
          id="trigger-delete-account-button"
        >
          <Trash2 className="w-4 h-4" />
          Delete Account
        </button>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
              id="delete-modal-backdrop"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-xl overflow-hidden z-10 border border-slate-100 dark:border-slate-800"
              id="delete-modal-container"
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
                    id="delete-account-password-input"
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
                    id="cancel-delete-account"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={isDeleting}
                    className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer select-none"
                    id="confirm-delete-account"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Account'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
