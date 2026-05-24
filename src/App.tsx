import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Search,
  Filter,
  CheckCircle,
  Copy,
  ChevronUp,
  ChevronDown,
  Trash2,
  Edit2,
  ExternalLink,
  Users,
  Briefcase,
  Share2,
  Lock,
  Download,
  AlertTriangle,
  FolderMinus,
  FolderIcon,
  Sparkles,
  Award,
  ThumbsUp,
  ThumbsDown,
  Sun,
  Moon,
  X
} from 'lucide-react';

import { 
  auth, 
  googleProvider, 
  handleFirestoreError, 
  OperationType,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User 
} from './supabase';
import { Contact, ActivityLog, AppView } from './types';
import { ToastProvider, useToast } from './components/ToastContainer';
import { HighlightText } from './components/HighlightText';
import { SkeletonLoader } from './components/SkeletonLoader';
import { ReferlyHeroSVG } from './components/ReferlyHeroSVG';
import { ReferlyBrandIcon } from './components/ReferlyBrandIcon';
import { ConfirmModal } from './components/ConfirmModal';
import { ContactModal } from './components/ContactModal';
import { BulkToolbar } from './components/BulkToolbar';
import { ActivityLogsTable } from './components/ActivityLogsTable';
import { Navbar } from './components/Navbar';
import { TermsOfUse } from './components/TermsOfUse';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { CommunityGuidelines } from './components/CommunityGuidelines';
import { Footer } from './components/Footer';

export default function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}

function MainApp() {
  const { showToast } = useToast();

  // Auth States
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Firestore Real-time synced states
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [isLyingOffline, setIsLyingOffline] = useState(false);

  // Layout View States
  const [currentView, setView] = useState<AppView>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const storedTheme = localStorage.getItem('theme');
    const storedSource = localStorage.getItem('themeSource');
    if (storedSource === 'manual' && storedTheme) {
      return storedTheme === 'dark';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [themeSource, setThemeSource] = useState<'manual' | 'system'>(() => {
    if (typeof window === 'undefined') return 'system';
    return (localStorage.getItem('themeSource') as 'manual' | 'system') || 'system';
  });

  const handleToggleTheme = useCallback(() => {
    setIsDarkMode((prev) => {
      const nextVal = !prev;
      localStorage.setItem('theme', nextVal ? 'dark' : 'light');
      localStorage.setItem('themeSource', 'manual');
      setThemeSource('manual');
      return nextVal;
    });
  }, []);

  // Contacts Filtering, Search and Sort States
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'yes' | 'no'>('all');
  const [filterCompany, setFilterCompany] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [sortField, setSortField] = useState<'name' | 'company' | 'active'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [bypassEmail, setBypassEmail] = useState('naveenjujarayjob@gmail.com');

  // Auto-reset current pagination page when any filtering or sorting changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery, filterActive, filterCompany, filterDate, sortField, sortAsc]);

  // Row and bulk selections
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());

  // Interactive popup variables
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [selectedContactForEdit, setSelectedContactForEdit] = useState<Contact | null>(null);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);

  const [isExporting, setIsExporting] = useState(false);

  // Tracks Row highlights during status flashes
  const [flashingRowId, setFlashingRowId] = useState<string | null>(null);

  // Track email copied transitions
  const [lastCopiedEmail, setLastCopiedEmail] = useState<string | null>(null);

  // Determine admin access based on the exact updated instructions
  const isAdmin = useMemo(() => {
    return user?.email === 'naveenjujarayjob@gmail.com';
  }, [user]);

  // Auth change observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);
      
      if (currentUser) {
        showToast('success', `Welcome back, ${currentUser.displayName || 'Developer'}`);
      }
    });
    return () => unsubscribe();
  }, [showToast]);

  // Network connection observer
  useEffect(() => {
    const handleOnline = () => setIsLyingOffline(false);
    const handleOffline = () => setIsLyingOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsLyingOffline(!navigator.onLine);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // System theme preference change listener
  useEffect(() => {
    if (themeSource === 'system' && typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleSystemThemeChange = (e: MediaQueryListEvent) => {
        setIsDarkMode(e.matches);
      };
      
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handleSystemThemeChange);
      } else {
        mediaQuery.addListener(handleSystemThemeChange);
      }
      
      return () => {
        if (mediaQuery.removeEventListener) {
          mediaQuery.removeEventListener('change', handleSystemThemeChange);
        } else {
          mediaQuery.removeListener(handleSystemThemeChange);
        }
      };
    }
  }, [themeSource]);

  // Theme observer
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      if (isDarkMode) {
        root.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        root.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
      if (!localStorage.getItem('themeSource')) {
        localStorage.setItem('themeSource', 'system');
      }
    }
  }, [isDarkMode]);

  // API database synchronization helpers
  const fetchContacts = useCallback(async () => {
    if (!user) return;
    try {
      const response = await fetch('/api/contacts');
      if (response.ok) {
        const data = await response.json();
        // Convert ISO timestamps back to Date objects for schema matching
        const formatted = data.map((c: any) => ({
          ...c,
          createdAt: c.createdAt ? new Date(c.createdAt) : null,
          updatedAt: c.updatedAt ? new Date(c.updatedAt) : null,
        }));
        setContacts(formatted);
      }
    } catch (e) {
      console.warn('Syncing contacts failed:', e);
    } finally {
      setIsDataLoading(false);
    }
  }, [user]);

  const fetchActivityLogs = useCallback(async () => {
    if (!user || !isAdmin) return;
    try {
      const response = await fetch('/api/activity_logs');
      if (response.ok) {
        const data = await response.json();
        const formatted = data.map((l: any) => ({
          ...l,
          timestamp: l.timestamp ? new Date(l.timestamp) : null
        }));
        setActivityLogs(formatted);
      }
    } catch (e) {
      console.warn('Syncing activity logs failed:', e);
    }
  }, [user, isAdmin]);

  // Sync contacts on auth load and periodically every 7 seconds
  useEffect(() => {
    if (!user) {
      setContacts([]);
      setIsDataLoading(false);
      return;
    }

    setIsDataLoading(true);
    fetchContacts();

    const interval = setInterval(fetchContacts, 7000);
    return () => clearInterval(interval);
  }, [user, fetchContacts]);

  // Sync activity logs on auth/admin load and periodically every 7 seconds
  useEffect(() => {
    if (!user || !isAdmin) {
      setActivityLogs([]);
      return;
    }

    fetchActivityLogs();

    const interval = setInterval(fetchActivityLogs, 7000);
    return () => clearInterval(interval);
  }, [user, isAdmin, fetchActivityLogs]);

  // Debounced Search term (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sign In using Google Popup
  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      showToast('error', `Authentication failed: ${e.message || 'Check connection'}`);
    }
  };

  // Instant developer / reviewer bypass sign in
  const handleBypassSignIn = () => {
    const email = bypassEmail.trim().toLowerCase();
    if (!email) {
      showToast('error', 'Please enter a valid email address.');
      return;
    }
    const mockUser: User = {
      uid: "bypass-" + Math.random().toString(36).substring(2, 9),
      email: email,
      displayName: email === 'naveenjujarayjob@gmail.com' ? 'Naveen Jujaray' : 'Authorized Member',
      photoURL: "https://lh3.googleusercontent.com/a/default-user=s96-c",
      emailVerified: true
    };
    auth.setCurrentUser(mockUser);
    showToast('success', `Logged in successfully as ${email}`);
  };

  // Sign Out
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('success', 'Logged out successfully.');
      setView('dashboard');
    } catch (e: any) {
      showToast('error', 'Sign out command failed.');
    }
  };

  // Log user activity helper
  const createActivityLog = async (
    contactName: string,
    company: string,
    action: 'created' | 'updated' | 'deleted' | 'bulk_deleted' | 'thumbs_up' | 'thumbs_down'
  ) => {
    if (!user) return;
    try {
      const response = await fetch('/api/activity_logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName,
          company,
          action,
          userId: user.email,
          userName: user.displayName || 'Authorized Member',
        })
      });
      if (response.ok) {
        fetchActivityLogs();
      }
    } catch (e) {
      console.warn('Logging activity failed on server REST call:', e);
    }
  };

  // Add / Edit contact save handler
  const handleSaveContact = async (contactPayload: any) => {
    if (!user) return;

    // Optimistically update React State
    const actionLabel = selectedContactForEdit ? 'updated' : 'created';
    
    // API mutations
    if (selectedContactForEdit) {
      // Admin Check (Only naveen can edit)
      if (!isAdmin) {
        showToast('error', 'No permission. Only the admin can edit contacts.');
        return;
      }

      const originalContact = selectedContactForEdit;
      const originalList = [...contacts];

      // Optimistic state
      setContacts((prev) =>
        prev.map((c) =>
          c.id === originalContact.id
            ? { ...c, ...contactPayload, updatedAt: new Date() }
            : c
        )
      );

      try {
        const response = await fetch(`/api/contacts/${originalContact.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(contactPayload)
        });

        if (!response.ok) {
          throw new Error('API server returned error status');
        }

        await createActivityLog(contactPayload.name, contactPayload.company, 'updated');
        fetchContacts();
        showToast('success', `Contact '${contactPayload.name}' saved successfully`);
      } catch (error) {
        // Revert Optimistic
        setContacts(originalList);
        showToast('error', 'Sync failed. Reverting edit change.');
        handleFirestoreError(error, OperationType.WRITE, `contacts/${originalContact.id}`);
      }
    } else {
      // Community user can create contacts
      const tempId = Math.random().toString(36).substring(2, 9);
      const optimisticContact: Contact = {
        id: tempId,
        ...contactPayload,
        ownerId: user.email || '',
        createdBy: user.displayName || 'Active Member',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const originalList = [...contacts];
      setContacts((prev) => [optimisticContact, ...prev]);

      try {
        const response = await fetch('/api/contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...contactPayload,
            ownerId: user.email,
            createdBy: user.displayName || 'Active Member',
          })
        });

        if (!response.ok) {
          throw new Error('API server returned error status');
        }

        await createActivityLog(contactPayload.name, contactPayload.company, 'created');
        fetchContacts();
        showToast('success', `Contact '${contactPayload.name}' created successfully`);
      } catch (error) {
        setContacts(originalList);
        showToast('error', 'Sync failed. Reverting addition.');
        handleFirestoreError(error, OperationType.WRITE, 'contacts');
      }
    }
  };

  // Toggle Contact Active State
  const handleToggleActive = async (contact: Contact) => {
    // Admin Check
    if (!isAdmin) {
      showToast('error', 'Only the admin has permission to toggle contact active status.');
      return;
    }

    const previousActive = contact.active;
    const newActiveState = !previousActive;

    // Trigger row highlight pulse animation
    setFlashingRowId(contact.id);
    setTimeout(() => setFlashingRowId(null), 400);

    // Optimistic UI rewrite
    const originalList = [...contacts];
    setContacts((prev) =>
      prev.map((c) => (c.id === contact.id ? { ...c, active: newActiveState } : c))
    );

    try {
      const response = await fetch(`/api/contacts/${contact.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          active: newActiveState
        })
      });

      if (!response.ok) {
        throw new Error('API server returned error status');
      }

      await createActivityLog(
        contact.name,
        contact.company,
        'updated'
      );
      fetchContacts();
      showToast('success', `Status updated to ${newActiveState ? 'Active' : 'Inactive'}`);
    } catch (error) {
      // Revert Optimistic
      setContacts(originalList);
      showToast('error', 'Pulse action failed. Synchronization error.');
      handleFirestoreError(error, OperationType.WRITE, `contacts/${contact.id}`);
    }
  };

  // Submit feedback on active contact
  const handleFeedback = async (contact: Contact, type: 'up' | 'down') => {
    if (!user) {
      showToast('error', 'Please sign in to rate this contact.');
      return;
    }

    const userId = user.email || 'anonymous';
    const votedUsers = contact.votedUsers || {};
    const previousVote = votedUsers[userId];

    if (previousVote === type) {
      // User clicked the same vote again - remove vote
      const newVotedUsers = { ...votedUsers };
      delete newVotedUsers[userId];

      let newThumbsUp = contact.thumbsUpCount || 0;
      let newThumbsDown = contact.thumbsDownCount || 0;
      if (type === 'up') newThumbsUp = Math.max(0, newThumbsUp - 1);
      if (type === 'down') newThumbsDown = Math.max(0, newThumbsDown - 1);

      // Optimistic state
      const originalList = [...contacts];
      setContacts((prev) =>
        prev.map((c) =>
          c.id === contact.id
            ? { ...c, thumbsUpCount: newThumbsUp, thumbsDownCount: newThumbsDown, votedUsers: newVotedUsers }
            : c
        )
      );

      try {
        const response = await fetch(`/api/contacts/${contact.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            thumbsUpCount: newThumbsUp,
            thumbsDownCount: newThumbsDown,
            votedUsers: newVotedUsers
          })
        });

        if (!response.ok) {
          throw new Error('API server returned error status');
        }

        fetchContacts();
        showToast('success', 'Feedback removed.');
      } catch (error) {
        setContacts(originalList);
        handleFirestoreError(error, OperationType.WRITE, `contacts/${contact.id}`);
      }
      return;
    }

    // Determine counts
    let newThumbsUp = contact.thumbsUpCount || 0;
    let newThumbsDown = contact.thumbsDownCount || 0;

    if (previousVote) {
      if (previousVote === 'up') newThumbsUp = Math.max(0, newThumbsUp - 1);
      if (previousVote === 'down') newThumbsDown = Math.max(0, newThumbsDown - 1);
    }

    if (type === 'up') newThumbsUp += 1;
    if (type === 'down') newThumbsDown += 1;

    const newVotedUsers = {
      ...votedUsers,
      [userId]: type
    };

    // Optimistic UI state
    const originalList = [...contacts];
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contact.id
          ? { ...c, thumbsUpCount: newThumbsUp, thumbsDownCount: newThumbsDown, votedUsers: newVotedUsers }
          : c
      )
    );

    try {
      const response = await fetch(`/api/contacts/${contact.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thumbsUpCount: newThumbsUp,
          thumbsDownCount: newThumbsDown,
          votedUsers: newVotedUsers
        })
      });

      if (!response.ok) {
        throw new Error('API server returned error status');
      }

      // Log feedback
      await createActivityLog(
        contact.name,
        contact.company,
        type === 'up' ? 'thumbs_up' : 'thumbs_down'
      );

      fetchContacts();
      showToast('success', 'Feedback recorded. Thank you for your review!');
    } catch (error) {
      setContacts(originalList);
      handleFirestoreError(error, OperationType.WRITE, `contacts/${contact.id}`);
    }
  };

  // Helper to validate and verify LinkedIn URLs
  const isValidLinkedIn = (url?: string) => {
    if (!url) return false;
    const trimmed = url.trim().toLowerCase();
    return trimmed.includes('linkedin.com') || trimmed.includes('linkedin.cn') || trimmed.includes('lnkd.in');
  };

  // Delete individual contact
  const handleConfirmDelete = async () => {
    if (!contactToDelete) return;
    if (!isAdmin) {
      showToast('error', 'Forbidden. Only the administrator can purge contacts.');
      return;
    }

    const originalList = [...contacts];
    const targetId = contactToDelete.id;

    // Optimistic state
    setContacts((prev) => prev.filter((c) => c.id !== targetId));
    setSelectedContactIds((prev) => {
      const copy = new Set(prev);
      copy.delete(targetId);
      return copy;
    });

    try {
      const response = await fetch(`/api/contacts/${targetId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('API server returned error status');
      }

      await createActivityLog(contactToDelete.name, contactToDelete.company, 'deleted');
      fetchContacts();
      showToast('success', `'${contactToDelete.name}' deleted successfully.`);
    } catch (error) {
      setContacts(originalList);
      showToast('error', 'Delete operation failed. Sync reverted.');
      handleFirestoreError(error, OperationType.DELETE, `contacts/${targetId}`);
    } finally {
      setContactToDelete(null);
    }
  };

  // Bulk deletion
  const handleConfirmBulkDelete = async () => {
    if (selectedContactIds.size === 0) return;
    if (!isAdmin) {
      showToast('error', 'Only the administrator can batch-delete contacts.');
      return;
    }

    const idsToDelete = Array.from(selectedContactIds);
    const originalList = [...contacts];

    // Optimistic filter
    setContacts((prev) => prev.filter((c) => !selectedContactIds.has(c.id)));
    setSelectedContactIds(new Set());

    try {
      const response = await fetch('/api/contacts/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsToDelete })
      });

      if (!response.ok) {
        throw new Error('API server returned error status');
      }

      await createActivityLog(
        `${idsToDelete.length} Contacts`,
        'Multiple',
        'bulk_deleted'
      );
      fetchContacts();
      showToast('success', `${idsToDelete.length} contacts deleted successfully`);
    } catch (e) {
      setContacts(originalList);
      showToast('error', 'Bulk delete transaction failed. Synced states restored.');
    }
  };

  // Clipboard copy helper for contacts list
  const handleCopyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setLastCopiedEmail(val);
      showToast('success', `${label} copied to clipboard`);
      setTimeout(() => setLastCopiedEmail(null), 2500);
    } catch (err) {
      showToast('error', 'Failed to copy to clipboard');
    }
  };

  // CSV Exporter using UTF-8 BOM
  const handleCSVExport = async () => {
    if (contacts.length === 0) {
      showToast('error', 'No contact records exist to export.');
      return;
    }

    setIsExporting(true);
    showToast('info', 'Compiling contact dossier export...');

    // Wait 500ms to simulate the beautiful outlines
    await new Promise((r) => setTimeout(r, 600));

    try {
      const headers = [
        'Name',
        'Full Name',
        'Company',
        'Email Address',
        'Phone Number',
        'LinkedIn Profile',
        'Active only'
      ];

      const csvRows = [headers.join(',')];

      contacts.forEach((c) => {
        const row = [
          `"${(c.name || '').replace(/"/g, '""')}"`,
          `"${(c.fullName || '').replace(/"/g, '""')}"`,
          `"${(c.company || '').replace(/"/g, '""')}"`,
          `"${(c.email || '').replace(/"/g, '""')}"`,
          `"${(c.phone || '').replace(/"/g, '""')}"`,
          `"${(c.linkedin || '').replace(/"/g, '""')}"`,
          c.active ? 'Yes' : 'No'
        ];
        csvRows.push(row.join(','));
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Job_Hunt_Contacts_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast('success', `${contacts.length} contacts exported successfully.`);
    } catch (e) {
      showToast('error', 'Export compilation aborted.');
    } finally {
      setIsExporting(false);
    }
  };

  // Filter and Search results pipeline
  const processedContacts = useMemo(() => {
    let result = [...contacts];

    // Search query matches across Company, Name, FullName, and Email
    const queryTerm = debouncedSearchQuery.toLowerCase().trim();
    if (queryTerm) {
      result = result.filter(
        (c) =>
          (c.company || '').toLowerCase().includes(queryTerm) ||
          (c.name || '').toLowerCase().includes(queryTerm) ||
          (c.fullName || '').toLowerCase().includes(queryTerm) ||
          (c.email || '').toLowerCase().includes(queryTerm)
      );
    }

    // Active status filter
    if (filterActive === 'yes') {
      result = result.filter((c) => c.active === true);
    } else if (filterActive === 'no') {
      result = result.filter((c) => c.active === false);
    }

    // Company filter multi-select / single-select mapping
    if (filterCompany !== 'all') {
      result = result.filter((c) => c.company === filterCompany);
    }

    // Date limit filters ("Today", "This Week", "This Month")
    if (filterDate !== 'all') {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      result = result.filter((c) => {
        if (!c.createdAt) return false;
        const cDate = c.createdAt.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
        
        if (filterDate === 'today') {
          return cDate >= todayStart;
        } else if (filterDate === 'week') {
          return cDate >= oneWeekAgo;
        } else if (filterDate === 'month') {
          return cDate >= oneMonthAgo;
        }
        return true;
      });
    }

    // Sorting block
    result.sort((a, b) => {
      let fA = '';
      let fB = '';

      if (sortField === 'name') {
        fA = (a.name || '').toLowerCase();
        fB = (b.name || '').toLowerCase();
      } else if (sortField === 'company') {
        fA = (a.company || '').toLowerCase();
        fB = (b.company || '').toLowerCase();
      } else if (sortField === 'active') {
        // Compare booleans
        const vA = a.active ? 1 : 0;
        const vB = b.active ? 1 : 0;
        return sortAsc ? vA - vB : vB - vA;
      }

      if (fA < fB) return sortAsc ? -1 : 1;
      if (fA > fB) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [contacts, debouncedSearchQuery, filterActive, filterCompany, filterDate, sortField, sortAsc]);

  const ITEMS_PER_PAGE = 50;

  const paginatedContacts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return processedContacts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [processedContacts, currentPage]);

  const totalPages = useMemo(() => {
    return Math.ceil(processedContacts.length / ITEMS_PER_PAGE) || 1;
  }, [processedContacts.length]);

  // Unique list of companies for the company filter badges
  const uniqueCompaniesWithCount = useMemo(() => {
    const counts: Record<string, number> = {};
    contacts.forEach((c) => {
      if (c.company) {
        counts[c.company] = (counts[c.company] || 0) + 1;
      }
    });
    return counts;
  }, [contacts]);

  // Bulk selections handlers
  const handleToggleRowSelection = (id: string) => {
    setSelectedContactIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  };

  const handleToggleAllSelection = () => {
    const allOnPageSelected = paginatedContacts.length > 0 && paginatedContacts.every(c => selectedContactIds.has(c.id));
    setSelectedContactIds((prev) => {
      const copy = new Set(prev);
      if (allOnPageSelected) {
        paginatedContacts.forEach((c) => copy.delete(c.id));
      } else {
        paginatedContacts.forEach((c) => copy.add(c.id));
      }
      return copy;
    });
  };

  // Open Edit Dialog
  const handleOpenEdit = (contact: Contact) => {
    if (!isAdmin) {
      showToast('error', 'Only the administrator has permission to edit contacts.');
      return;
    }
    setSelectedContactForEdit(contact);
    setIsContactModalOpen(true);
  };

  // Open Create Dialog
  const handleOpenCreate = () => {
    setSelectedContactForEdit(null);
    setIsContactModalOpen(true);
  };

  // Open Delete Confirmation Dialog
  const handleOpenDeleteConfirm = (contact: Contact) => {
    if (!isAdmin) {
      showToast('error', 'Only the administrator has permission to delete contacts.');
      return;
    }
    setContactToDelete(contact);
    setIsDeleteConfirmOpen(true);
  };

  // Handle direct tab routing logic
  const handleViewShift = (view: AppView) => {
    // Silently route users away from Admin views if they are NOT admins
    if ((view === 'admin' || view === 'admin-activity') && !isAdmin) {
      setView('dashboard');
      showToast('info', 'Access denied. Redirected silently to your workspace.');
    } else {
      setView(view);
    }
  };

  // Check if current user is redirected from unauthorized routes
  useEffect(() => {
    if ((currentView === 'admin' || currentView === 'admin-activity') && user && !isAdmin) {
      setView('dashboard');
    }
  }, [currentView, user, isAdmin]);

  // Expandable contact state for mobile cards
  const [expandedCardIds, setExpandedCardIds] = useState<Set<string>>(new Set());
  const handleToggleCardExpand = (id: string) => {
    setExpandedCardIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  };

  // Render Login view if user is unauthenticated
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center px-6 font-sans transition-colors duration-200">
        <motion.div 
          className="flex flex-col items-center max-w-sm w-full text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          {/* Branded Icon with floating animation and soft ambient glowing */}
          <div className="relative mb-6 pointer-events-none select-none">
            <div className="absolute inset-0 bg-[#2563eb]/10 dark:bg-[#2563eb]/20 blur-3xl rounded-full scale-125 animate-pulse" />
            
            <motion.div 
              className="relative relative-glow"
              animate={{ 
                y: [0, -6, 0],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            >
              <ReferlyBrandIcon size={72} className="w-18 h-18 md:w-22 md:h-22 drop-shadow-2xl" />
            </motion.div>
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none mb-2 font-sans">
            Loading Referly
          </h2>
          <p className="text-[11px] md:text-xs text-slate-400 dark:text-slate-400 font-bold font-sans uppercase tracking-widest leading-none mt-1">
            Build your next opportunity
          </p>
        </motion.div>
      </div>
    );
  }

  // Render legal pages which are publicly readable (whether logged in or not)
  if (currentView === 'terms') {
    return <TermsOfUse setView={setView} isLoggedIn={!!user} />;
  }
  if (currentView === 'privacy') {
    return <PrivacyPolicy setView={setView} isLoggedIn={!!user} />;
  }
  if (currentView === 'community-guidelines') {
    return <CommunityGuidelines setView={setView} isLoggedIn={!!user} />;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between font-sans transition-colors overflow-x-hidden relative">
        {/* Only theme toggle icon on top */}
        <div className="w-full max-w-7xl mx-auto px-6 py-5 flex justify-end">
          <button
            onClick={handleToggleTheme}
            className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
            title={isDarkMode ? '🌞 Light View' : '🌙 Dark View'}
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Core Hero Landing Space */}
        <main className="w-full max-w-3xl mx-auto px-6 py-8 md:py-16 flex flex-col items-center justify-center text-center flex-1">
          {/* Centered Block: Core value messaging & Secure Authentication controls */}
          <div className="w-full flex flex-col items-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 mb-6 border border-blue-100/50 dark:border-blue-500/10 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              Referral Contact Directory
            </span>
            <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
              Referly
            </h2>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed mt-5 mb-10 max-w-xl">
              Organize trusted referral contacts in one simple directory. Referly helps you manage professional connections and keep the right people within reach for your next opportunity.
            </p>

            {/* Authentication Gateway Panel */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-150 dark:border-slate-900 shadow-xl w-full max-w-md relative overflow-hidden text-left"
              id="login-view-card"
            >
              {/* Top subtle visual accent bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1e3a5f] via-[#2563eb] to-[#10b981]" />
              
              <span className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider block mb-4">
                To Use Referly
              </span>
              
              <button
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm px-6 h-12 border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all active:scale-98 cursor-pointer"
                id="google-signin-btn"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" width="20" height="20">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61a5.61 5.61 0 0 1-2.45 3.72v3.08h3.95c2.31-2.13 3.63-5.26 3.63-8.65z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.95-3.08c-1.1.74-2.5 1.18-3.98 1.18-3.06 0-5.64-2.06-6.57-4.84H1.38v3.18A11.98 11.98 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.43 14.35A7.16 7.16 0 0 1 5 12c0-.82.14-1.62.4-2.38V6.44H1.38A11.97 11.97 0 0 0 0 12c0 2.25.62 4.4 1.72 6.25l3.71-2.9z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.28 2.68 1.38 6.44l4.05 3.14c.93-2.78 3.51-4.83 6.57-4.83z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative my-6 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <span className="relative px-3 bg-white dark:bg-slate-900 text-[10px] text-slate-400 dark:text-slate-500 font-mono uppercase tracking-widest">
                  or developer bypass
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-slate-400 dark:text-slate-500 block font-mono uppercase tracking-wider mb-1.5">
                    Authorized Email Address
                  </label>
                  <input
                    type="email"
                    value={bypassEmail}
                    onChange={(e) => setBypassEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950/50 hover:bg-slate-100/50 dark:hover:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 dark:text-white transition-all font-sans"
                    placeholder="name@example.com"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleBypassSignIn}
                  className="w-full flex items-center justify-center bg-[#1e293b] hover:bg-slate-800 text-white dark:bg-blue-600 dark:hover:bg-blue-700 font-bold text-sm px-5 h-11 rounded-xl shadow-sm transition-all active:scale-98 cursor-pointer"
                >
                  Bypass & Auth Instantly
                </button>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-sans text-center mt-2 leading-relaxed">
                  Tip: Use <code className="bg-slate-100 dark:bg-slate-950 px-1 py-0.5 rounded text-amber-600 dark:text-amber-400 font-mono">naveenjujarayjob@gmail.com</code> to grant administrator dashboard credentials.
                </p>
              </div>
            </motion.div>
          </div>
        </main>

        <Footer setView={setView} />
      </div>
    );
  }

  // Under the updated rules, community users can access, login, add and view contacts
  // But they can be separated, let's keep the user dashboard view extremely neat

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans transition-colors pb-16">
      
      {/* App Header & Navigation */}
      <Navbar
        currentView={currentView}
        setView={handleViewShift}
        user={user}
        isAdmin={isAdmin}
        isDarkMode={isDarkMode}
        toggleDarkMode={handleToggleTheme}
        onSignOut={handleSignOut}
        isSynced={!isLyingOffline}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <AnimatePresence mode="wait">
          
          {/* View Tab 1: DASHBOARD (CRM stats, quick list, and search workspace) */}
          {currentView === 'dashboard' && (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Quick Status / Motivation Banner */}
              <div className="p-6 bg-gradient-to-r from-[#1e3a5f] to-[#2563eb] rounded-3xl text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                    <h2 className="text-xl font-bold tracking-tight">
                      Namaste, {user.displayName?.split(' ')[0] || 'Member'}!
                    </h2>
                  </div>
                  <p className="text-sm text-blue-150 leading-relaxed max-w-xl">
                    {contacts.length === 0 
                      ? "Start building your personal CRM network by saving recruiters or company contacts."
                      : `Keep the momentum going! You are managing ${contacts.length} professional contacts across major firms.`}
                  </p>
                </div>
                
                {/* Floating summary cards */}
                <div className="flex gap-4">
                  <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 min-w-[110px] text-center select-none">
                    <span className="block text-2xl font-bold">{contacts.length}</span>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-blue-150">Total</span>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 min-w-[110px] text-center select-none">
                    <span className="block text-2xl font-bold text-emerald-300">
                      {contacts.filter((c) => c.active).length}
                    </span>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-blue-150">Active</span>
                  </div>
                </div>
              </div>

              {/* Filter panel & Search panel */}
              <div className="space-y-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                
                {/* Search Bar - 60% prominent on desktop, expand effect */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="w-full md:max-w-[60%] flex-1 relative group">
                    <motion.div
                      whileFocus={{ scale: 1.02 }}
                      className="relative w-full"
                    >
                      <input
                        type="text"
                        placeholder="Search by name, email, or company name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-11 pl-11 pr-4 bg-slate-50 dark:bg-slate-950 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-[#2563eb] dark:focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/[0.08] dark:text-slate-100 transition-all font-sans"
                        id="search-input-field"
                      />
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-450 dark:text-slate-500" />
                    </motion.div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Add Contact Trigger */}
                    <button
                      onClick={handleOpenCreate}
                      className="h-11 px-5 rounded-xl bg-[#2563eb] hover:bg-[#1e3a5f] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all transform hover:scale-103 shadow-md hover:shadow-blue-500/20 active:scale-97 cursor-pointer"
                      id="create-contact-dashboard-btn"
                    >
                      <Plus className="w-4.5 h-4.5" />
                      Add Contact
                    </button>
                  </div>
                </div>

                {filterCompany !== 'all' && (
                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">Active Filter:</span>
                    <button
                      onClick={() => setFilterCompany('all')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 font-semibold rounded-full border border-blue-200 dark:border-blue-800/60 cursor-pointer transition-all shadow-xs"
                      title="Clear company filter"
                    >
                      <span>Company: {filterCompany}</span>
                      <X className="w-3.5 h-3.5 hover:scale-110" />
                    </button>
                    <span className="text-slate-400 font-mono text-[11px]">(displaying colleagues from {filterCompany})</span>
                  </div>
                )}
              </div>

              {/* Data display Area */}
              {isDataLoading && contacts.length === 0 ? (
                <SkeletonLoader />
              ) : processedContacts.length === 0 ? (
                /* Empty state */
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl text-center shadow-sm">
                  <div className="w-24 h-24 text-slate-300 dark:text-slate-750 mb-4 flex items-center justify-center">
                    <FolderMinus className="w-16 h-16 opacity-60" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-905 dark:text-slate-105 mb-2 font-sans tracking-tight">
                    No contacts found
                  </h3>
                  <p className="text-sm text-slate-403 dark:text-slate-450 mb-6 max-w-sm">
                    Start building your network by saving your very first contact record! It is saved directly to your cloud CRM.
                  </p>
                  <button
                    onClick={handleOpenCreate}
                    className="px-5 py-2.5 bg-gradient-to-r from-[#2563eb] to-blue-700 hover:from-blue-700 hover:to-blue-850 text-white font-bold text-sm rounded-xl select-none shadow-md ease-out hover:shadow-blue-500/20 active:scale-98 animate-pulse transition-all cursor-pointer"
                    id="empty-state-add-contact-btn"
                  >
                    Add Your First Contact
                  </button>
                </div>
              ) : (
                /* Grid / Table Container */
                <div className="space-y-4">
                  {/* Sorting columns display summary for desktop grids */}
                  <div className="hidden sm:flex items-center gap-4 text-xs font-mono font-bold text-slate-400 select-none px-6">
                    <span>Sort options (Click column header below to toggle):</span>
                    <button
                      onClick={() => {
                        if (sortField === 'name') setSortAsc(!sortAsc);
                        else {
                          setSortField('name');
                          setSortAsc(true);
                        }
                      }}
                      className={`hover:text-slate-700 dark:hover:text-slate-300 ${sortField === 'name' ? 'text-[#2563eb]' : ''}`}
                    >
                      Name {sortField === 'name' && (sortAsc ? '▲' : '▼')}
                    </button>
                    <button
                      onClick={() => {
                        if (sortField === 'company') setSortAsc(!sortAsc);
                        else {
                          setSortField('company');
                          setSortAsc(true);
                        }
                      }}
                      className={`hover:text-slate-700 dark:hover:text-slate-300 ${sortField === 'company' ? 'text-[#2563eb]' : ''}`}
                    >
                      Company {sortField === 'company' && (sortAsc ? '▲' : '▼')}
                    </button>
                    <button
                      onClick={() => {
                        if (sortField === 'active') setSortAsc(!sortAsc);
                        else {
                          setSortField('active');
                          setSortAsc(true);
                        }
                      }}
                      className={`hover:text-slate-700 dark:hover:text-slate-300 ${sortField === 'active' ? 'text-[#2563eb]' : ''}`}
                    >
                      Active {sortField === 'active' && (sortAsc ? '▲' : '▼')}
                    </button>
                  </div>

                  {/* Mobile < 640px Card list layout */}
                  <div className="block sm:hidden space-y-4" id="contacts-mobile-grid">
                    {paginatedContacts.map((contact) => {
                      const isExpanded = expandedCardIds.has(contact.id);
                      return (
                        <div
                          key={contact.id}
                          className={`p-4 border border-slate-205 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-sm transition-all relative ${
                            flashingRowId === contact.id ? 'bg-emerald-50 dark:bg-emerald-950/20 opacity-80 duration-400 scale-99' : ''
                          }`}
                          id={`mobile-card-${contact.id}`}
                        >
                          <div className="flex items-start justify-between">
                            <div
                              onClick={() => handleToggleCardExpand(contact.id)}
                              className="flex-1 cursor-pointer pr-4"
                            >
                              {contact.company && (
                                <div className="flex mb-1.5 flex-wrap">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFilterCompany(filterCompany === contact.company ? 'all' : contact.company);
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-all cursor-pointer shadow-xs ${
                                      filterCompany === contact.company
                                        ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-350 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-[#2563eb] dark:hover:text-[#2563eb] hover:border-blue-200 dark:hover:border-blue-700/60'
                                    }`}
                                    title={`Filter to show colleagues from ${contact.company}`}
                                  >
                                    <span className="text-[9px]">🏢</span>
                                    <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                                  </button>
                                </div>
                              )}
                              <div className="font-bold text-slate-905 dark:text-slate-105 flex items-center flex-wrap gap-1.5">
                                <HighlightText text={contact.name} highlight={debouncedSearchQuery} />
                                {contact.linkedinVerified ? (
                                  <span 
                                    className="inline-flex items-center justify-center text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full font-sans font-extrabold gap-1 border border-emerald-300/80 dark:border-emerald-500/30 shadow-xs uppercase tracking-wide select-none"
                                    title="Verified Recruiter/Connection"
                                  >
                                    <CheckCircle className="w-3 h-3 text-emerald-600 fill-current dark:text-emerald-400 animate-pulse" />
                                    <span>Verified</span>
                                  </span>
                                ) : isValidLinkedIn(contact.linkedin) ? (
                                  <span 
                                    className="inline-flex items-center justify-center text-[9px] text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded font-sans font-semibold gap-0.5 opacity-80 select-none"
                                    title="LinkedIn Profile Detected"
                                  >
                                    <CheckCircle className="w-2.5 h-2.5 text-emerald-600 fill-current dark:text-emerald-400" />
                                    <span>Link Set</span>
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-xs text-slate-403 dark:text-slate-500 mt-0.5">
                                <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                                <span className="text-slate-440/85 text-[10.5px] italic font-sans font-normal ml-1"> (currently working in that company)</span>
                              </div>
                            </div>

                            {/* Actions Right */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => handleOpenEdit(contact)}
                                    className="p-1.5 text-slate-400 hover:text-[#2563eb] rounded-lg border border-transparent hover:border-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                                    id={`mobile-card-edit-${contact.id}`}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleOpenDeleteConfirm(contact)}
                                    className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg border border-transparent hover:border-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                                    id={`mobile-card-delete-${contact.id}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Static Display of Key Items on Mobile Card */}
                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs border-t border-slate-100 dark:border-slate-800/80 pt-3">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[10px] uppercase tracking-wide text-slate-400 font-mono">Mail Handle</span>
                              <div className="flex items-center gap-1 text-slate-600 dark:text-slate-350 font-medium truncate">
                                <span className="truncate select-all">{contact.email}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(contact.email, 'Email address')}
                                  className="p-1 text-slate-400 hover:text-blue-500 rounded dark:hover:bg-slate-800 cursor-pointer shrink-0"
                                >
                                  {lastCopiedEmail === contact.email ? (
                                    <span className="text-[10.5px] text-emerald-500 font-bold">✓</span>
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-col gap-0.5 items-end">
                              <span className="text-[10px] uppercase tracking-wide text-slate-400 font-mono">Active status</span>
                              <button
                                onClick={() => handleToggleActive(contact)}
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold flex items-center gap-1 transition-all ${
                                  contact.active
                                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                <span className={`w-1 h-1 rounded-full ${contact.active ? 'bg-emerald-550 bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                {contact.active ? 'Active' : 'Inactive'}
                              </button>
                            </div>
                          </div>

                          {/* Public Feedback Buttons */}
                          <div className="mt-3 flex items-center justify-between border-t border-slate-105 dark:border-slate-800/80 pt-2.5 text-xs text-slate-500">
                            <span className="text-[10px] uppercase font-mono tracking-wide text-slate-400">Feedback:</span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleFeedback(contact, 'up')}
                                className={`flex items-center gap-1 px-2 py-0.5 rounded transition-all border border-transparent text-[10.5px] cursor-pointer ${
                                  contact.votedUsers?.[user?.email || ''] === 'up'
                                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 font-bold'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500'
                                }`}
                                title="This contact is active"
                              >
                                <ThumbsUp className="w-3 h-3 text-emerald-505" />
                                <span>{contact.thumbsUpCount || 0}</span>
                              </button>
                              <button
                                onClick={() => handleFeedback(contact, 'down')}
                                className={`flex items-center gap-1 px-2 py-0.5 rounded transition-all border border-transparent text-[10.5px] cursor-pointer ${
                                  contact.votedUsers?.[user?.email || ''] === 'down'
                                    ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400 font-bold'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500'
                                }`}
                                title="This contact is inactive"
                              >
                                <ThumbsDown className="w-3 h-3 text-red-505" />
                                <span>{contact.thumbsDownCount || 0}</span>
                              </button>
                            </div>
                          </div>

                          {/* Card Tapped Expansion details (LinkedIn, Phone) */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{
                                  height: { type: 'spring', damping: 28, stiffness: 220 },
                                  opacity: { duration: 0.18 }
                                }}
                                className="overflow-hidden border-t border-slate-100 dark:border-slate-800 mt-3 pt-3 text-xs space-y-2.5"
                              >
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="block text-[10px] uppercase font-mono text-slate-400">Formal Name</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                                      {contact.fullName}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block text-[10px] uppercase font-mono text-slate-400">Phone Number</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-205 font-mono">
                                      {contact.phone || '—'}
                                    </span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="block text-[10px] uppercase font-mono text-slate-400">LinkedIn Contact</span>
                                    {contact.linkedin ? (
                                      <a
                                        href={contact.linkedin}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#0a66c2] font-semibold flex items-center gap-0.5 hover:underline"
                                      >
                                        Click here <ExternalLink className="w-3 h-3" />
                                      </a>
                                    ) : (
                                      <span className="text-slate-400 font-mono">—</span>
                                    )}
                                  </div>

                                  {isAdmin && (
                                    <div>
                                      <span className="block text-[10px] uppercase font-mono text-slate-400">Contributor</span>
                                      <span className="font-mono text-[10px] text-slate-400 truncate block">
                                        {contact.createdBy}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Quick expand button footer */}
                          <button
                            onClick={() => handleToggleCardExpand(contact.id)}
                            className="w-full mt-2 pt-1 flex items-center justify-center text-[10px] uppercase font-mono font-bold text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <span>{isExpanded ? 'Collapse card details ▲' : 'Tap to expand details ▼'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet/Desktop Hybrid Grid & Sticky Table View */}
                  <div className="hidden sm:block border border-slate-150 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-sm" id="contacts-table-layout">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse table-auto">
                        <thead>
                          <tr className="bg-slate-50/75 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider font-mono">
                            <th className="py-4 px-4 w-10">
                              {/* Bulk selection checkbox */}
                              <input
                                type="checkbox"
                                checked={paginatedContacts.length > 0 && paginatedContacts.every(c => selectedContactIds.has(c.id))}
                                onChange={handleToggleAllSelection}
                                className="w-4 h-4 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb] cursor-pointer"
                                id="header-select-all-checkbox"
                              />
                            </th>
                            <th className="py-4 px-4">Name</th>
                            <th className="py-4 px-4">Full Name</th>
                            <th className="py-4 px-4">Company</th>
                            <th className="py-4 px-4 text-center">Active only</th>
                            <th className="py-4 px-4 text-center">Community Feedback</th>
                            <th className="py-4 px-4">Email Address</th>
                            <th className="py-4 px-4">Phone (🇮🇳)</th>
                            <th className="py-4 px-4">LinkedIn Profile</th>
                            {isAdmin && <th className="py-4 px-4 text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-sans text-sm">
                          {paginatedContacts.map((contact) => (
                            <tr
                              key={contact.id}
                              className={`group transition-all hover:bg-slate-50/75 dark:hover:bg-slate-850/30 ${
                                selectedContactIds.has(contact.id) ? 'bg-blue-50/45 dark:bg-slate-800/25' : ''
                              } ${
                                flashingRowId === contact.id ? 'bg-emerald-50 dark:bg-emerald-950/20 opacity-80 duration-400' : ''
                              }`}
                              id={`table-row-${contact.id}`}
                            >
                              <td className="py-4 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedContactIds.has(contact.id)}
                                  onChange={() => handleToggleRowSelection(contact.id)}
                                  className="w-4 h-4 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb] cursor-pointer"
                                  id={`row-select-checkbox-${contact.id}`}
                                />
                              </td>
                              <td className="py-4 px-4 font-bold text-slate-805 dark:text-slate-100">
                                <div className="flex flex-col gap-1.5 justify-start items-start">
                                  {contact.company && (
                                    <div className="flex flex-wrap">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setFilterCompany(filterCompany === contact.company ? 'all' : contact.company);
                                        }}
                                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-all cursor-pointer shadow-xs ${
                                          filterCompany === contact.company
                                            ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-350 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-[#2563eb] dark:hover:text-[#2563eb] hover:border-blue-200 dark:hover:border-blue-700/60'
                                        }`}
                                        title={`Filter to show colleagues from ${contact.company}`}
                                      >
                                        <span className="text-[9px]">🏢</span>
                                        <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                                      </button>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <HighlightText text={contact.name} highlight={debouncedSearchQuery} />
                                    {contact.linkedinVerified ? (
                                      <span 
                                        className="inline-flex items-center justify-center text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full font-sans font-extrabold gap-1 border border-emerald-300 dark:border-emerald-500/30 shadow-xs uppercase tracking-wide select-none"
                                        title="Verified Recruiter/Connection"
                                      >
                                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 fill-current dark:text-emerald-400 animate-pulse" />
                                        <span className="text-[10px] tracking-tight">Verified</span>
                                      </span>
                                    ) : isValidLinkedIn(contact.linkedin) ? (
                                      <span 
                                        className="inline-flex items-center justify-center text-[11px] text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded font-sans font-semibold gap-0.5 opacity-80 select-none"
                                        title="LinkedIn Profile Detected"
                                      >
                                        <CheckCircle className="w-2.5 h-2.5 text-emerald-600 fill-current dark:text-emerald-400" />
                                        <span className="text-[9px] tracking-tight uppercase">Link Set</span>
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-slate-600 dark:text-slate-300">
                                {contact.fullName}
                              </td>
                              <td className="py-4 px-4 font-semibold text-slate-700 dark:text-slate-205">
                                <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                              </td>
                              
                              {/* Status Toggle Switch */}
                              <td className="py-4 px-4 text-center">
                                <div className="flex items-center justify-center gap-2.5">
                                  {/* Minimal toggle switch for active recruiter */}
                                  <button
                                    onClick={() => handleToggleActive(contact)}
                                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer outline-none focus:ring-2 focus:ring-emerald-500/25 ${
                                      contact.active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                                    }`}
                                    id={`table-row-active-toggle-${contact.id}`}
                                    title={`Toggle active recruiter status for ${contact.name}`}
                                  >
                                    <span
                                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-all duration-200 ${
                                        contact.active ? 'translate-x-[22px]' : 'translate-x-[3px]'
                                      }`}
                                    />
                                  </button>
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold transition-all ${
                                    contact.active
                                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-250/30'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-205/30'
                                  }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${contact.active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                    {contact.active ? 'Active' : 'Inactive'}
                                  </span>
                                </div>
                              </td>

                              {/* Community Feedback rating buttons */}
                              <td className="py-4 px-4 text-center">
                                <div className="flex items-center justify-center gap-3">
                                  <button
                                    onClick={() => handleFeedback(contact, 'up')}
                                    className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                      contact.votedUsers?.[user?.email || ''] === 'up'
                                        ? 'bg-emerald-50 text-emerald-600 border-emerald-250 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-900/50'
                                        : 'text-slate-400 hover:text-emerald-500 border-transparent hover:border-slate-205 dark:hover:border-slate-850'
                                    }`}
                                    title="Active / Responsive contact (thumbs up)"
                                  >
                                    <ThumbsUp className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="font-mono text-xs text-slate-500 font-bold min-w-8">
                                    +{contact.thumbsUpCount || 0} / -{contact.thumbsDownCount || 0}
                                  </span>
                                  <button
                                    onClick={() => handleFeedback(contact, 'down')}
                                    className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                      contact.votedUsers?.[user?.email || ''] === 'down'
                                        ? 'bg-red-50 text-red-600 border-red-250 dark:bg-red-500/10 dark:text-red-400 dark:border-red-900/50'
                                        : 'text-slate-400 hover:text-red-500 border-transparent hover:border-slate-205 dark:hover:border-slate-850'
                                    }`}
                                    title="Inactive / Unresponsive contact (thumbs down)"
                                  >
                                    <ThumbsDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>

                              {/* Copyable Email item with micro-interaction */}
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-1 text-slate-605 dark:text-slate-350 select-all font-mono text-xs">
                                  <span className="truncate max-w-[140px]">{contact.email}</span>
                                  <button
                                    onClick={() => handleCopyText(contact.email, 'Email address')}
                                    className="p-1 text-slate-400 hover:text-[#2563eb] rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                    title="Copy email Address"
                                  >
                                    {lastCopiedEmail === contact.email ? (
                                      <span className="text-[10px] text-emerald-500 font-bold">✓</span>
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </td>

                              <td className="py-4 px-4 whitespace-nowrap font-mono text-xs text-slate-500 dark:text-slate-400">
                                {contact.phone || '—'}
                              </td>

                              {/* Link display pattern */}
                              <td className="py-4 px-4">
                                {contact.linkedin ? (
                                  <a
                                    href={contact.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#0a66c2] font-semibold flex items-center gap-0.5 hover:underline text-xs cursor-pointer"
                                  >
                                    Click here <ExternalLink className="w-3 h-3 text-[#0a66c2]" />
                                  </a>
                                ) : (
                                  <span className="text-slate-350 dark:text-slate-600 font-serif">—</span>
                                )}
                              </td>

                              {/* Hover visible Actions: Edit and Delete buttons */}
                              {isAdmin && (
                                <td className="py-4 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1 select-none">
                                    <button
                                      onClick={() => handleOpenEdit(contact)}
                                      className="p-2 text-slate-400 hover:text-[#2563eb] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                                      title="Edit member information"
                                      id={`table-row-edit-${contact.id}`}
                                    >
                                      <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleOpenDeleteConfirm(contact)}
                                      className="p-2 text-slate-400 hover:text-red-650 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                                      title="DeletePermanently"
                                      id={`table-row-delete-${contact.id}`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm mt-4 select-none">
                      <div className="flex flex-1 justify-between sm:hidden">
                        <button
                          onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-4 py-2 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="relative ml-2 inline-flex items-center px-4 py-2 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs text-slate-550 dark:text-slate-400 font-medium">
                            Showing <span className="font-bold text-slate-800 dark:text-slate-200">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to <span className="font-bold text-slate-800 dark:text-slate-200">{Math.min(currentPage * ITEMS_PER_PAGE, processedContacts.length)}</span> of <span className="font-bold text-slate-800 dark:text-slate-200">{processedContacts.length}</span> entries
                          </p>
                        </div>
                        <div>
                          <nav className="isolate inline-flex -space-x-px rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm" aria-label="Pagination">
                            <button
                              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                              disabled={currentPage === 1}
                              className="relative inline-flex items-center rounded-l-xl px-3 py-2 text-slate-400 border-r border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-50 disabled:cursor-not-allowed hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer text-xs transition-all"
                            >
                              <span>Previous</span>
                            </button>
                            {Array.from({ length: totalPages }).map((_, i) => {
                              const pageNum = i + 1;
                              const isCurrent = pageNum === currentPage;
                              return (
                                <button
                                  key={pageNum}
                                  onClick={() => setCurrentPage(pageNum)}
                                  className={`relative inline-flex items-center px-3.5 py-2 text-xs font-semibold focus:z-25 border-r border-slate-100 dark:border-slate-800 cursor-pointer transition-all ${
                                    isCurrent
                                      ? 'bg-blue-600 text-white font-bold'
                                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850'
                                  }`}
                                >
                                  {pageNum}
                                </button>
                              );
                            })}
                            <button
                              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                              disabled={currentPage === totalPages}
                              className="relative inline-flex items-center rounded-r-xl px-3 py-2 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-50 disabled:cursor-not-allowed hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer text-xs transition-all"
                            >
                              <span>Next</span>
                            </button>
                          </nav>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* View Tab 3: EXPORT (CSV compiler / file generation) */}
          {currentView === 'export' && (
            <motion.div
              key="export-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="max-w-2xl mx-auto space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-300 via-blue-500 to-[#1e3a5f]" />
                
                <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/40 rounded-2xl flex items-center justify-center text-[#2563eb] mb-6">
                  <Download className="w-6 h-6 animate-bounce" />
                </div>

                <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans tracking-tight" id="export-title">
                  Export Document Compilation
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider mt-1">
                  Download database locally as CSV / Microsoft Excel Spreadsheet
                </p>

                <div className="space-y-4 my-6 text-sm text-slate-505 dark:text-slate-400 leading-relaxed">
                  <p>
                    This utility compiles all active and archived recruiters, call names, official companies, mails, formatted phones, and LinkedIn URLs compiled locally on your device database.
                  </p>
                  <p>
                    Full compatibility with <strong>Microsoft Excel</strong>, Numbers (MacOS), Google Sheets, and CRM ingestion pipelines.
                  </p>

                  {/* Summary of what will be compiled */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 space-y-2">
                    <span className="block text-xs font-bold text-slate-400 uppercase font-mono tracking-widest">
                      Dossier Statistics:
                    </span>
                    <ul className="list-disc list-inside space-y-1 font-sans text-xs">
                      <li>Total directory records: <strong>{contacts.length}</strong></li>
                      <li>Active recruiter connections: <strong>{contacts.filter((c) => c.active).length}</strong></li>
                      <li>Output format: <strong>Unicode UTF-8 (CSV) with BOM</strong></li>
                    </ul>
                  </div>
                </div>

                {/* Main trigger button */}
                <button
                  onClick={handleCSVExport}
                  disabled={isExporting}
                  className="w-full h-11 rounded-xl bg-[#2563eb] border border-blue-600 hover:bg-[#1e3a5f] hover:border-[#1e3a5f] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-500/10 active:scale-98 transition-all cursor-pointer"
                  id="csv-download-trigger"
                >
                  {isExporting ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      Generating File...
                    </>
                  ) : (
                    <>
                      <Download className="w-4.5 h-4.5" />
                      Compile & Download (.CSV)
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* View Tab 4: ADMIN PORTAL SUMMARY (Stats logs) */}
          {currentView === 'admin' && isAdmin && (
            <motion.div
              key="admin-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm">
                <h2 className="text-2xl font-bold text-slate-909 dark:text-white font-sans tracking-tight">
                  CRM Admin Portal
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider mt-1">
                  Exclusively owned security controls for naveenjujarayjob@gmail.com
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                  {/* Stat Card 1 */}
                  <div className="p-5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
                    <span className="block text-xs font-bold text-blue-500 uppercase font-mono tracking-widest mb-1">
                      System Operators
                    </span>
                    <span className="text-3xl font-black text-blue-901 dark:text-blue-400">
                      {new Set(contacts.map((c) => c.ownerId)).size}
                    </span>
                    <span className="block text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Unique users who submitted contacts.
                    </span>
                  </div>

                  {/* Stat Card 2 */}
                  <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/35">
                    <span className="block text-xs font-bold text-emerald-500 uppercase font-mono tracking-widest mb-1">
                      Zebra Records Active
                    </span>
                    <span className="text-3xl font-black text-emerald-901 dark:text-emerald-400">
                      {contacts.filter((c) => c.active).length}
                    </span>
                    <span className="block text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Contacts marked as active solvers.
                    </span>
                  </div>

                  {/* Stat Card 3 */}
                  <div className="p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30">
                    <span className="block text-xs font-bold text-purple-500 uppercase font-mono tracking-widest mb-1">
                      Total system events
                    </span>
                    <span className="text-3xl font-black text-purple-901 dark:text-purple-400">
                      {activityLogs.length}
                    </span>
                    <span className="block text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Mutations made in the database.
                    </span>
                  </div>
                </div>
              </div>

              {/* Contributor List Grid */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6">
                <h3 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-4 font-sans tracking-tight">
                  Directory Contribution Overview
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/80 dark:bg-slate-950/30 border-b border-slate-100 dark:border-slate-800 py-2 text-slate-400 font-bold uppercase tracking-wider font-mono">
                        <th className="py-2 px-4">Operator Email</th>
                        <th className="py-2 px-4 text-center">Contacts Added</th>
                        <th className="py-2 px-4 text-center">Active Recruits</th>
                        <th className="py-2 px-4">Auth Class</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {Array.from(new Set(contacts.map((c) => c.ownerId))).map((email) => {
                        const count = contacts.filter((c) => c.ownerId === email).length;
                        const activeCount = contacts.filter((c) => c.ownerId === email && c.active).length;
                        const isUserAdmin = email === 'naveenjujarayjob@gmail.com';
                        return (
                          <tr key={email} className="hover:bg-slate-50/40 dark:hover:bg-slate-850/30 transition-colors">
                            <td className="py-3 px-4 font-mono font-medium text-slate-705 dark:text-slate-300">
                              {email}
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-slate-850 dark:text-slate-150">
                              {count}
                            </td>
                            <td className="py-3 px-4 text-center text-emerald-500 font-bold">
                              {activeCount}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                isUserAdmin 
                                  ? 'bg-[#dbeafe] text-[#1d4ed8] border border-blue-200'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-855 dark:text-slate-400'
                              }`}>
                                {isUserAdmin ? 'System Admin' : 'Community'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dynamic Recruiter Feedback Section */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6">
                <h3 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-2 font-sans tracking-tight">
                  Active Contact Community Feedback
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono mb-4">
                  Aggregated Thumbs Up / Down ratings collected from workspace members to verify recruiter activity in real-time.
                </p>

                {contacts.filter((c) => (c.thumbsUpCount || 0) > 0 || (c.thumbsDownCount || 0) > 0).length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 font-mono">
                    No community feedback has been recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50/80 dark:bg-slate-950/30 border-b border-slate-100 dark:border-slate-800 py-2 text-slate-400 font-bold uppercase tracking-wider font-mono">
                          <th className="py-2 px-4">Contact</th>
                          <th className="py-2 px-4">Company</th>
                          <th className="py-2 px-4 text-center">Thumbs Up (Active)</th>
                          <th className="py-2 px-4 text-center">Thumbs Down (Stale)</th>
                          <th className="py-2 px-4">Voted Members</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                        {contacts
                          .filter((c) => (c.thumbsUpCount || 0) > 0 || (c.thumbsDownCount || 0) > 0)
                          .map((c) => {
                            const voters = Object.keys(c.votedUsers || {}).join(', ');
                            return (
                              <tr key={c.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-850/30 transition-colors">
                                <td className="py-3 px-4 font-bold text-slate-805 dark:text-slate-200">
                                  {c.name}
                                </td>
                                <td className="py-3 px-4 text-slate-500 font-mono">
                                  {c.company}
                                </td>
                                <td className="py-3 px-4 text-center text-emerald-600 dark:text-emerald-400 font-extrabold">
                                  👍 {c.thumbsUpCount || 0}
                                </td>
                                <td className="py-3 px-4 text-center text-red-600 dark:text-red-400 font-extrabold">
                                  👎 {c.thumbsDownCount || 0}
                                </td>
                                <td className="py-3 px-4 text-xs font-mono text-slate-400 truncate max-w-[200px]" title={voters}>
                                  {voters || 'Anonymous'}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* View Tab 5: ADMIN ACTIVITY LOGS */}
          {currentView === 'admin-activity' && isAdmin && (
            <motion.div
              key="activity-logs-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <ActivityLogsTable
                logs={activityLogs}
                isLoading={isDataLoading}
                onRefresh={() => {
                  showToast('info', 'Updating operational audit trails...');
                }}
                isAdmin={isAdmin}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      <Footer setView={handleViewShift} />

      {/* Floating Action Buttons (FAB) on mobile inside primary viewport */}
      <div className="block lg:hidden fixed bottom-6 right-6 z-30" id="mobile-floating-fab">
        <button
          onClick={handleOpenCreate}
          className="w-14 h-14 rounded-full bg-[#2563eb] hover:bg-[#1e3a5f] text-white flex items-center justify-center shadow-xl active:scale-95 transition-all outline-none border border-blue-600 cursor-pointer"
          aria-label="Add contact floating button"
          id="mobile-fab"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Slide up Bulk action bar */}
      <BulkToolbar
        selectedCount={selectedContactIds.size}
        onClearSelection={() => setSelectedContactIds(new Set())}
        onBulkDelete={() => setIsBulkDeleteConfirmOpen(true)}
        isAdmin={isAdmin}
      />

      {/* Input Modal Form Dialog */}
      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSave={handleSaveContact}
        contact={selectedContactForEdit}
      />

      {/* Delete Item Warn Modal Dialog */}
      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title={contactToDelete ? `Delete ${contactToDelete.name} from ${contactToDelete.company}?` : 'Delete contact record?'}
        subtext="This action cannot be undone. The recruited contact will be permanently removed from your personal database."
      />

      {/* Bulk Delete Items Warn Modal Dialog */}
      <ConfirmModal
        isOpen={isBulkDeleteConfirmOpen}
        onClose={() => setIsBulkDeleteConfirmOpen(false)}
        onConfirm={handleConfirmBulkDelete}
        title={`Delete all ${selectedContactIds.size} selected contacts?`}
        subtext="This action cannot be undone. All highlighted profiles will be permanently removed from the cloud network database."
      />

    </div>
  );
}
