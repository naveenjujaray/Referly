import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Search,
  Filter,
  MoreVertical,
  CheckCircle2,
  XCircle,
  X,
  Clock,
  Eye,
  EyeOff,
  Copy,
  UserCog,
  Shield,
  Trash2,
  Ban
} from 'lucide-react';
import { format } from 'date-fns';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  lastLogin?: string;
  profileImage?: string;
  rawPassword?: string;
  contactsAdded: number;
  feedbackSubmitted: number;
  authMethod: string;
}

interface UserManagementProps {
  token: string;
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ token, showToast }) => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [sortMethod, setSortMethod] = useState<'Newest' | 'Oldest' | 'Most Active' | 'Least Active'>('Newest');

  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/user/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load user management details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleUpdateStatus = async (userId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/user/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to update status');
      }
      
      showToast('success', `User status updated to ${newStatus}`);
      fetchUsers();
      if (selectedUser?.id === userId) {
        setSelectedUser(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/user/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to update role');
      }
      
      showToast('success', `User role updated to ${newRole}`);
      fetchUsers();
      if (selectedUser?.id === userId) {
        setSelectedUser(prev => prev ? { ...prev, role: newRole } : null);
      }
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const filteredUsers = users.filter(u => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    }
    if (statusFilter !== 'All' && u.status !== statusFilter.toLowerCase()) return false;
    if (roleFilter !== 'All' && u.role !== roleFilter.toLowerCase()) return false;
    return true;
  }).sort((a, b) => {
    if (sortMethod === 'Newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortMethod === 'Oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (sortMethod === 'Most Active') return b.contactsAdded - a.contactsAdded;
    if (sortMethod === 'Least Active') return a.contactsAdded - b.contactsAdded;
    return 0;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400 border border-emerald-200';
      case 'suspended': return 'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/10 dark:border-yellow-500/20 dark:text-yellow-400 border border-yellow-200';
      case 'deleted': return 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-400 border border-red-200';
      default: return 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:border-white/20 dark:text-slate-300 border border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-transparent dark:premium-glass-card shadow-sm dark:shadow-[0_10px_35px_rgba(0,0,0,0.28)] backdrop-blur-xl border border-slate-100 dark:border-[rgba(255,255,255,0.06)] rounded-[32px] p-6 sm:p-8">
        {/* Header */}
        <div className="relative mb-8 overflow-hidden rounded-[24px] bg-slate-50 dark:bg-[#0A1224] border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] p-6 sm:p-8 shadow-sm">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2.5">
                <Users className="w-6 h-6 text-[#2563eb]" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-sans">
                  User Management
                </h2>
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                Premium admin control center for user accounts, security controls, and operational overrides.
              </p>
            </div>
            <span className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold shadow-sm bg-blue-50 text-blue-700 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 dark:text-blue-400 font-mono tracking-widest">
              {filteredUsers.length} USERS
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="sticky top-0 z-20 flex flex-col md:flex-row items-center justify-between gap-4 py-4 bg-white/60 dark:bg-transparent dark:premium-glass-card backdrop-blur-md rounded-2xl mb-6">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 focus:ring-2 focus:ring-blue-500 dark:text-white placeholder-slate-400 transition-all outline-hidden"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0A1224] text-slate-700 dark:text-slate-300 outline-hidden font-medium cursor-pointer"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
              <option value="Deleted">Deleted</option>
            </select>
            
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0A1224] text-slate-700 dark:text-slate-300 outline-hidden font-medium cursor-pointer"
            >
              <option value="All">All Roles</option>
              <option value="User">User</option>
              <option value="Admin">Admin</option>
            </select>

            <select
              value={sortMethod}
              onChange={(e: any) => setSortMethod(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0A1224] text-slate-700 dark:text-slate-300 outline-hidden font-medium cursor-pointer"
            >
              <option value="Newest">Newest First</option>
              <option value="Oldest">Oldest First</option>
              <option value="Most Active">Most Active</option>
              <option value="Least Active">Least Active</option>
            </select>
          </div>
        </div>

        {/* Table View */}
        <div 
          className="border border-slate-150 dark:border-white/5 bg-white dark:bg-transparent dark:premium-glass-card rounded-[28px] overflow-hidden shadow-sm dark:shadow-2xl transition-all" 
          id="users-table-layout"
        >
          <div className="overflow-x-auto max-h-[680px] overflow-y-auto custom-scrollbar relative min-h-[300px]">
            {isLoading ? (
              /* Shimmering Table Skeleton Loader */
              <div className="p-6 animate-pulse space-y-4">
                <div className="h-10 bg-slate-100 dark:bg-white/5 rounded-xl w-full" />
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-white/5">
                    <div className="flex items-center gap-3 w-1/3">
                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-white/5" />
                      <div className="space-y-2 flex-1">
                        <div className="h-3.5 bg-slate-200 dark:bg-white/5 rounded w-3/4" />
                        <div className="h-3 bg-slate-150 dark:bg-white/5 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="h-6 bg-slate-200 dark:bg-white/5 rounded w-16" />
                    <div className="h-6 bg-slate-200 dark:bg-white/5 rounded w-16" />
                    <div className="h-4 bg-slate-200 dark:bg-white/5 rounded w-24 hidden md:block" />
                    <div className="h-4 bg-slate-200 dark:bg-white/5 rounded w-24 hidden xl:block" />
                    <div className="h-8 bg-slate-200 dark:bg-white/5 rounded w-8" />
                  </div>
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
                <Users className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm font-medium">No users found</p>
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse table-auto">
                <thead className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-900/80 backdrop-blur-xl shadow-sm border-b border-slate-100 dark:border-white/5">
                  <tr className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
                    <th className="py-4 px-4">User</th>
                    <th className="py-4 px-4">Role</th>
                    <th className="py-4 px-4">Status</th>
                    <th className="py-4 px-4 hidden md:table-cell">Auth</th>
                    <th className="py-4 px-4 hidden xl:table-cell">Reg Date</th>
                    <th className="py-4 px-4 text-right animate-pulse-slow">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-sans">
                  {filteredUsers.map((user) => (
                    <tr 
                      key={user.id} 
                      className={`group transition-all duration-300 ease-out hover:bg-slate-50/90 dark:hover:bg-white/5 cursor-pointer ${
                        selectedUser?.id === user.id ? 'selected-row bg-blue-50/45 dark:bg-white/10' : ''
                      }`}
                      onClick={() => {
                        setSelectedUser(user);
                      }}
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          {user.profileImage ? (
                            <img src={user.profileImage} alt="" className="w-9 h-9 rounded-full border border-slate-200 dark:border-white/10" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-slate-150 dark:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-300 font-bold text-xs shadow-xs">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-805 dark:text-slate-100 text-sm tracking-tight">{user.name}</div>
                            <div className="text-slate-550 dark:text-slate-400 text-xs truncate max-w-[150px] sm:max-w-[200px]">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all shadow-xs backdrop-blur-xs ${
                          user.role === 'admin' 
                            ? 'bg-purple-600/10 border border-purple-500/20 text-purple-700 dark:text-purple-400' 
                            : 'bg-slate-100/80 border border-slate-200/60 dark:bg-white/5 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all shadow-xs backdrop-blur-xs ${getStatusColor(user.status)}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            user.status === 'active' ? 'bg-emerald-500' : user.status === 'suspended' ? 'bg-yellow-500' : 'bg-red-500'
                          }`} />
                          {user.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 hidden md:table-cell">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-white/[0.02] border border-slate-200/50 dark:border-white/5 shadow-inner">
                          ✉️ {user.authMethod}
                        </span>
                      </td>
                      <td className="py-4 px-4 hidden xl:table-cell text-xs font-medium text-slate-500 dark:text-slate-400 font-mono">
                        {format(new Date(user.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button 
                          className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-all hover:scale-105 active:scale-95 cursor-pointer border border-transparent hover:border-blue-200/50 dark:hover:border-blue-500/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUser(user);
                          }}
                        >
                          <UserCog className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* User Details centered glass popup modal */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" id="user-details-modal-portal">
            {/* Backdrop blurring effect background */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-[4px] transition-all"
              id="user-details-modal-backdrop"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: {
                  y: { type: 'spring', damping: 25, stiffness: 250 },
                  scale: { duration: 0.2 },
                },
              }}
              exit={{ opacity: 0, y: 20, scale: 0.95, transition: { duration: 0.2 } }}
              className="relative bg-white dark:bg-transparent dark:premium-glass-card rounded-[28px] w-full max-w-xl p-6 md:p-8 overflow-hidden shadow-2xl border border-slate-100 dark:border-white/5 z-10 backdrop-blur-xl flex flex-col"
              id="user-details-modal-body"
            >
              {/* Top subtle visual accent bar (Thin premium edge light) */}
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-blue-500/20 via-blue-400 to-blue-500/20" />

              {/* Header */}
              <div className="flex items-center justify-between border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] bg-slate-50 dark:bg-[#0A1224] p-5 rounded-2xl mb-6 shadow-sm">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-105 font-sans tracking-tight">
                    User Control Center
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider mt-1">
                    Manage security guidelines & roles
                  </p>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer p-1.5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10 dark:bg-[#0D1730] bg-white shadow-sm hover:scale-105 active:scale-95"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Content body */}
              <div className="space-y-6 flex-1">
                {/* Profile Header */}
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50/40 dark:bg-white/[0.012] border border-slate-100/50 dark:border-white/5">
                  {selectedUser.profileImage ? (
                    <img src={selectedUser.profileImage} alt="" className="w-16 h-16 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-50 dark:from-blue-950/50 dark:to-indigo-950/20 border border-blue-200/50 dark:border-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 font-extrabold text-2xl shadow-sm">
                      {selectedUser.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white font-sans tracking-tight">{selectedUser.name}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-2.5 font-medium">{selectedUser.email}</p>
                    <div className="flex gap-2">
                       <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          selectedUser.role === 'admin' 
                            ? 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 dark:text-purple-400' 
                            : 'bg-slate-100 text-slate-600 dark:bg-white/10 border border-slate-200 dark:border-white/20 dark:text-slate-400'
                        }`}>
                          {selectedUser.role}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getStatusColor(selectedUser.status)}`}>
                          {selectedUser.status}
                        </span>
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50/40 dark:bg-white/[0.012] border border-slate-100/50 dark:border-white/5 flex flex-col items-center justify-center text-center shadow-xs">
                    <span className="block text-3xl font-extrabold text-[#2563eb] dark:text-blue-400 tracking-tight mb-1">{selectedUser.contactsAdded}</span>
                    <span className="block text-[10px] uppercase font-mono font-bold tracking-widest text-slate-400 dark:text-slate-500">Contacts Added</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50/40 dark:bg-white/[0.012] border border-slate-100/50 dark:border-white/5 flex flex-col items-center justify-center text-center shadow-xs">
                    <span className="block text-3xl font-extrabold text-[#2563eb] dark:text-blue-400 tracking-tight mb-1">{selectedUser.feedbackSubmitted}</span>
                    <span className="block text-[10px] uppercase font-mono font-bold tracking-widest text-slate-400 dark:text-slate-500">Feedback Logs</span>
                  </div>
                </div>

                {/* Metadata */}
                <div className="space-y-2 text-xs font-mono p-4 rounded-2xl bg-slate-50/20 dark:bg-black/10 border border-slate-100/50 dark:border-white/5">
                  <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-white/5">
                    <span className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px]">Signup Date</span>
                    <span className="text-slate-800 dark:text-slate-300 font-medium">
                      {format(new Date(selectedUser.createdAt), 'PPpp')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px]">Last Active</span>
                    <span className="text-slate-800 dark:text-slate-300 font-medium">
                      {selectedUser.lastLogin ? format(new Date(selectedUser.lastLogin), 'PPpp') : 'Never'}
                    </span>
                  </div>
                </div>

                {/* Administrative Controls */}
                <div className="pt-4 space-y-4 border-t border-slate-100 dark:border-white/10">
                  <h4 className="text-[10px] uppercase font-mono font-bold tracking-widest text-slate-400 dark:text-slate-550">Admin Actions</h4>
                  
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      <span>Role Selection</span>
                    </div>
                    <select
                      value={selectedUser.role}
                      onChange={(e) => handleUpdateRole(selectedUser.id, e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-black/20 text-slate-700 dark:text-slate-350 outline-hidden font-medium cursor-pointer focus:border-[#2563eb]"
                    >
                      <option value="user" className="dark:bg-[#0A1224]">Standard User</option>
                      <option value="admin" className="dark:bg-[#0A1224]">Administrator</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {selectedUser.status === 'suspended' ? (
                      <button
                        onClick={() => handleUpdateStatus(selectedUser.id, 'active')}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-xs"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Reactivate
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if(confirm("Are you sure you want to suspend this account? They won't be able to log in.")) {
                            handleUpdateStatus(selectedUser.id, 'suspended');
                          }
                        }}
                        disabled={selectedUser.status === 'deleted'}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-yellow-750 bg-yellow-50 hover:bg-yellow-105 dark:bg-yellow-500/10 dark:text-yellow-400 dark:hover:bg-yellow-500/20 border border-yellow-200 dark:border-yellow-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-xs disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <Ban className="w-4 h-4" /> Suspend
                      </button>
                    )}
                    
                    <button
                      onClick={() => {
                        if(confirm("Are you sure you want to soft delete this account? It limits access but preserves history.")) {
                          handleUpdateStatus(selectedUser.id, 'deleted');
                        }
                      }}
                      disabled={selectedUser.status === 'deleted'}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 border border-red-200 dark:border-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-xs disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <Trash2 className="w-4 h-4" /> Soft Delete
                    </button>
                  </div>
                </div>

                {/* Close modal controls */}
                <div className="flex gap-3 pt-4 mt-6 border-t border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(null)}
                    className="w-full sm:w-auto px-6 py-2.5 bg-white dark:bg-[#0D1730] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl transition-all active:scale-98 cursor-pointer border border-slate-200 dark:border-[rgba(255,255,255,0.06)] shadow-sm"
                  >
                    Close User Controls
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
