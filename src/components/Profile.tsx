import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Lock, User, Mail, Save } from 'lucide-react';
import { useToast } from './ToastContainer';

export const Profile = ({ user, isAdmin, onSignOut }: any) => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Danger Zone
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);


  useEffect(() => {
    fetch('/api/user/profile', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(r => r.json())
      .then(data => {
        setName(data.name);
        setEmail(data.email);
      });
  }, []);

  const handleUpdateName = async () => {
    if (!name.trim()) return showToast('error', 'Name cannot be empty');
    
    const res = await fetch('/api/user/profile', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}` 
      },
      body: JSON.stringify({ name: name.trim() })
    });
    
    if (res.ok) showToast('success', 'Name updated successfully');
  };

  const handleUpdatePassword = async () => {
    if (newPassword !== confirmPassword) return showToast('error', 'Passwords do not match');
    
    const res = await fetch('/api/user/password', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}` 
      },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    
    if (res.ok) {
      showToast('success', 'Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      const data = await res.json();
      showToast('error', data.error || 'Failed to update password');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');
    setIsDeleting(true);
    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ password: deletePassword })
      });

      if (!res.ok) {
        const data = await res.json();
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
    <div className="max-w-2xl mx-auto space-y-8 p-6">
      <h2 className="text-2xl font-bold">Profile</h2>
      
      {/* Name/Email */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <h3 className="font-semibold">Account Information</h3>
        <div>
          <label className="text-sm font-medium">Name</label>
          <input className="w-full h-11 px-4 rounded-xl border border-slate-200" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">Email</label>
          <input className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50" value={email} readOnly />
        </div>
        <button onClick={handleUpdateName} className="bg-blue-600 text-white px-4 py-2 rounded-xl">Save Changes</button>
      </div>

      {/* Password */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <h3 className="font-semibold">Password Settings</h3>
        <input type="password" placeholder="Current Password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className="w-full h-11 px-4 rounded-xl border border-slate-200" />
        <input type="password" placeholder="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full h-11 px-4 rounded-xl border border-slate-200" />
        <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full h-11 px-4 rounded-xl border border-slate-200" />
        <button onClick={handleUpdatePassword} className="bg-blue-600 text-white px-4 py-2 rounded-xl">Update Password</button>
      </div>

      {/* Danger Zone */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-red-200 dark:border-red-900/50 space-y-4">
        <h3 className="font-semibold text-red-600">Danger Zone</h3>
        <button onClick={() => setIsDeleteModalOpen(true)} className="bg-red-600 text-white px-4 py-2 rounded-xl">Delete Account</button>
      </div>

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
      
    </div>
  );
};
