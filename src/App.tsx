import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  writeBatch,
  enableIndexedDbPersistence
} from './lib/db';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from './lib/auth';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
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
  UserPlus,
  Calendar,
  Briefcase,
  Share2,
  Lock,
  Download,
  FileSpreadsheet,
  AlertTriangle,
  FolderMinus,
  FolderIcon,
  Sparkles,
  Award,
  ThumbsUp,
  ThumbsDown,
  Sun,
  Moon,
  X,
  ArrowUpDown,
  ShieldAlert,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import { db, googleProvider, handleFirestoreError, OperationType } from './lib/db';
import { auth } from './lib/auth';
import { Contact, ActivityLog, AppView } from './types';
import { ToastProvider, useToast } from './components/ToastContainer';
import { HighlightText } from './components/HighlightText';
import { SkeletonLoader } from './components/SkeletonLoader';
import { ReferlyHeroSVG } from './components/ReferlyHeroSVG';
import { ReferlyBrandIcon } from './components/ReferlyBrandIcon';
import { ConfirmModal } from './components/ConfirmModal';
import { ContactModal } from './components/ContactModal';
import { ImportModal } from './components/ImportModal';
import { CompanyTreemap } from './components/CompanyTreemap';
import { BulkToolbar } from './components/BulkToolbar';
import { ActivityLogsTable } from './components/ActivityLogsTable';
import { Navbar } from './components/Navbar';
import { TermsOfUse } from './components/TermsOfUse';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { CommunityGuidelines } from './components/CommunityGuidelines';
import { Footer } from './components/Footer';
import { AuthForm } from './components/AuthForm';
import { Profile } from './components/Profile';
import { UserManagement } from './components/UserManagement';

// Attempt to enable Firestore offline persistence
try {
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
      console.warn('Firestore persistence failed: multiple tabs open.');
    } else if (err.code === 'unimplemented-device') {
      console.warn('Firestore persistence failed: browser has no support.');
    }
  });
} catch (e) {
  console.warn('IndexedDB persistence setup skipped due to environment constraint.');
}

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

  // Admin stats for user visualization and last 7 days table
  const [adminStats, setAdminStats] = useState<{
    totalUsers: number;
    recentUsers: {
      id: string;
      name: string;
      email: string;
      referralCode: string;
      createdAt: string;
      lastLogin: string | null;
    }[];
    signupHistory: { date: string; count: number }[];
  } | null>(null);
  const [isAdminStatsLoading, setIsAdminStatsLoading] = useState(false);

  // Layout View States
  const [currentView, setView] = useState<AppView>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const stored = localStorage.getItem('theme');
    if (stored) return stored === 'dark';
    return true; // default to dark website theme
  });

  const handleToggleTheme = useCallback(() => {
    setIsDarkMode((prev) => {
      const nextVal = !prev;
      localStorage.setItem('theme', nextVal ? 'dark' : 'light');
      return nextVal;
    });
  }, []);

  // Contacts Filtering, Search and Sort States
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [filterActive, setFilterActive] = useState<'all' | 'yes' | 'no'>('all');
  const [filterCompany, setFilterCompany] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [sortField, setSortField] = useState<'name' | 'company' | 'active'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  
  // Admin Portal Pagination States
  const [adminRegPage, setAdminRegPage] = useState(1);
  const [adminContribPage, setAdminContribPage] = useState(1);
  const [adminFeedbackPage, setAdminFeedbackPage] = useState(1);
  const ADMIN_TABLE_ITEMS_PER_PAGE = 10;
  const [adminSubTab, setAdminSubTab] = useState<'analytics' | 'users'>('analytics');

  // Auto-reset current pagination page when any filtering or sorting changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery, filterActive, filterCompany, filterDate, sortField, sortAsc]);

  // Row and bulk selections
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());

  // Interactive popup variables
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [selectedContactForEdit, setSelectedContactForEdit] = useState<Contact | null>(null);
  
  // Search input ref
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        if (currentView === 'dashboard') {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentView]);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);

  const [isClearLogsModalOpen, setIsClearLogsModalOpen] = useState(false);
  const [isClearingLogs, setIsClearingLogs] = useState(false);

  const handleClearLogs = async () => {
    setIsClearingLogs(true);
    try {
      const token = localStorage.getItem('jwt');
      if (!token) {
        showToast('error', 'Authentication failed');
        return;
      }
      const res = await fetch('/api/activity_logs/clear', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        showToast('success', 'Activity logs cleared successfully');
        setIsClearLogsModalOpen(false);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast('error', errData.error || 'Unable to clear logs');
      }
    } catch {
      showToast('error', 'Unable to clear logs');
    } finally {
      setIsClearingLogs(false);
    }
  };

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Tracks Row highlights during status flashes
  const [flashingRowId, setFlashingRowId] = useState<string | null>(null);

  // Track email copied transitions
  const [lastCopiedEmail, setLastCopiedEmail] = useState<string | null>(null);

  // Scroll to Top state
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // Determine admin access based on the exact updated instructions
  const isAdmin = useMemo(() => {
    return user?.email === 'naveenjujarayjob@gmail.com';
  }, [user]);

  const hasShownWelcomeRef = useRef(false);

  // Auth change observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);
      
      if (currentUser && !hasShownWelcomeRef.current) {
        showToast('success', `Welcome back, ${currentUser.displayName || 'Developer'}`);
        hasShownWelcomeRef.current = true;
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

  // Override device preferences - website theme is source of truth
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      if (isDarkMode) {
        root.classList.add('dark');
        root.style.colorScheme = 'only dark';
      } else {
        root.classList.remove('dark');
        root.style.colorScheme = 'only light';
      }
    }
  }, [isDarkMode]);

  // Real-time Firestore sync of contacts
  useEffect(() => {
    if (!user) {
      setContacts([]);
      return;
    }

    setIsDataLoading(true);
    const contactsQuery = query(collection(db, 'contacts'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      contactsQuery,
      (snapshot) => {
        const list: Contact[] = [];
        snapshot.forEach((docSnap) => {
          const data = { id: docSnap.id, ...docSnap.data() } as Contact;
          
          // Dynamic Staleness Check: 
          // If downvotes > upvotes and the contact is older than 6 months, mark as inactive
          const downCount = data.thumbsDownCount || 0;
          const upCount = data.thumbsUpCount || 0;
          if (downCount > upCount && data.createdAt) {
            const createdAtDate = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
            const sixMonthsAgo = new Date();
            sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
            if (createdAtDate < sixMonthsAgo) {
              data.active = false; // Intentionally override dynamic state
            }
          }

          list.push(data);
        });
        setContacts(list);
        setIsDataLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'contacts');
        setIsDataLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Real-time Firestore sync of activity logs
  useEffect(() => {
    if (!user || !isAdmin) {
      setActivityLogs([]);
      return;
    }

    const logsQuery = query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(
      logsQuery,
      (snapshot) => {
        const list: ActivityLog[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as ActivityLog);
        });
        setActivityLogs(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'activity_logs');
      }
    );

    return () => unsubscribe();
  }, [user, isAdmin]);

  // Synchronize admin statistics
  useEffect(() => {
    if (!user || !isAdmin || currentView !== 'admin') {
      return;
    }

    const fetchAdminStats = async () => {
      setIsAdminStatsLoading(true);
      try {
        const token = localStorage.getItem('jwt');
        if (!token) return;
        const res = await fetch('/api/user/admin-stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAdminStats(data);
        }
      } catch (e) {
        console.error("Failed to load admin stats", e);
      } finally {
        setIsAdminStatsLoading(false);
      }
    };

    fetchAdminStats();
  }, [user, isAdmin, currentView]);

  // Debounced Search term (300ms) with shimmer tracking
  useEffect(() => {
    if (searchQuery !== debouncedSearchQuery) {
      setIsDebouncing(true);
    }
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setIsDebouncing(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearchQuery]);

  // Sign In removed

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
    action: 'created' | 'updated' | 'deleted' | 'bulk_deleted' | 'bulk_updated' | 'thumbs_up' | 'thumbs_down'
  ) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'activity_logs'), {
        contactName,
        company,
        action,
        userId: user.email,
        userName: user.displayName || 'Authorized Member',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      // Slidely log, do not crash if logs fail
      console.warn('Logging activity was blocked by Security Rules or Quota.');
    }
  };

  // Add / Edit contact save handler
  const handleSaveContact = async (contactPayload: any) => {
    if (!user) return;

    // Optimistically update React State
    const actionLabel = selectedContactForEdit ? 'updated' : 'created';
    
    // Cloud Firestore mutations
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
        const contactRef = doc(db, 'contacts', originalContact.id);
        await updateDoc(contactRef, {
          ...contactPayload,
          updatedAt: serverTimestamp()
        });

        // Trigger row pulse
        setFlashingRowId(originalContact.id);
        setTimeout(() => setFlashingRowId(null), 2000);

        await createActivityLog(contactPayload.name, contactPayload.company, 'updated');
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
        const docRef = await addDoc(collection(db, 'contacts'), {
          ...contactPayload,
          ownerId: user.email,
          createdBy: user.displayName || 'Active Member',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Trigger row pulse for the new item. 
        // Note: Snapshot might replace tempId quickly, but we set it here anyway.
        setFlashingRowId(docRef.id);
        setTimeout(() => setFlashingRowId(null), 2000);

        await createActivityLog(contactPayload.name, contactPayload.company, 'created');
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
    setTimeout(() => setFlashingRowId(null), 2000);

    // Optimistic UI rewrite
    const originalList = [...contacts];
    setContacts((prev) =>
      prev.map((c) => (c.id === contact.id ? { ...c, active: newActiveState } : c))
    );

    try {
      const contactRef = doc(db, 'contacts', contact.id);
      await updateDoc(contactRef, {
        active: newActiveState,
        updatedAt: serverTimestamp()
      });

      await createActivityLog(
        contact.name,
        contact.company,
        'updated'
      );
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
        const contactRef = doc(db, 'contacts', contact.id);
        await updateDoc(contactRef, {
          thumbsUpCount: newThumbsUp,
          thumbsDownCount: newThumbsDown,
          votedUsers: newVotedUsers,
          updatedAt: serverTimestamp()
        });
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
      const contactRef = doc(db, 'contacts', contact.id);
      await updateDoc(contactRef, {
        thumbsUpCount: newThumbsUp,
        thumbsDownCount: newThumbsDown,
        votedUsers: newVotedUsers,
        updatedAt: serverTimestamp()
      });

      // Log feedback
      await createActivityLog(
        contact.name,
        contact.company,
        type === 'up' ? 'thumbs_up' : 'thumbs_down'
      );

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
      const docRef = doc(db, 'contacts', targetId);
      await deleteDoc(docRef);

      await createActivityLog(contactToDelete.name, contactToDelete.company, 'deleted');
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
      const batch = writeBatch(db);
      idsToDelete.forEach((cId: string) => {
        batch.delete(doc(db, 'contacts', cId));
      });
      await batch.commit();

      await createActivityLog(
        `${idsToDelete.length} Contacts`,
        'Multiple',
        'bulk_deleted'
      );
      showToast('success', `${idsToDelete.length} contacts deleted successfully`);
    } catch (e) {
      setContacts(originalList);
      showToast('error', 'Bulk delete transaction failed. Synced states restored.');
    }
  };

  // Bulk active toggle
  const handleBulkToggleActive = async () => {
    if (selectedContactIds.size === 0) return;
    if (!isAdmin) {
      showToast('error', 'Only the administrator can batch-toggle active status.');
      return;
    }

    const idsToToggle = Array.from(selectedContactIds);
    const originalList = [...contacts];

    // Optimistically toggle all selected contacts
    setContacts((prev) => prev.map((c) => {
      if (selectedContactIds.has(c.id)) {
        return { ...c, active: !c.active };
      }
      return c;
    }));
    setSelectedContactIds(new Set());

    try {
      const batch = writeBatch(db);
      idsToToggle.forEach((cId: string) => {
        const matchingContact = originalList.find(c => c.id === cId);
        if (matchingContact) {
            batch.update(doc(db, 'contacts', cId), { 
                active: !matchingContact.active,
                updatedAt: serverTimestamp()
            });
        }
      });
      await batch.commit();

      await createActivityLog(
        `${idsToToggle.length} Contacts`,
        'Multiple',
        'bulk_updated'
      );
      showToast('success', `${idsToToggle.length} contacts toggled successfully`);
    } catch (e) {
      setContacts(originalList);
      showToast('error', 'Bulk toggle transaction failed. Synced states restored.');
      // The parameter for handleFirestoreError takes error, type, context
      handleFirestoreError(e, OperationType.WRITE, 'contacts_bulk_toggle');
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
    let contactsToExport = contacts;
    if (selectedContactIds.size > 0) {
      contactsToExport = contacts.filter((c) => selectedContactIds.has(c.id));
    }

    if (contactsToExport.length === 0) {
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

      contactsToExport.forEach((c) => {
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

      showToast('success', `${contactsToExport.length} contacts exported successfully.`);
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

  const uniqueCompanies = useMemo(() => {
    const companies = new Set<string>();
    contacts.forEach(c => {
      if (c.company) companies.add(c.company.trim());
    });
    return Array.from(companies).sort((a, b) => a.localeCompare(b));
  }, [contacts]);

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

  // Handle bulk importing contacts with duplicate detection
  const handleImportContacts = async (importedPayloads: any[]) => {
    if (!user) {
      showToast('error', 'Please log in to import contacts.');
      return;
    }

    const originalList = [...contacts];
    const contactsToUpdate: { id: string, data: any }[] = [];
    const contactsToAdd: any[] = [];
    let skippedIdenticalCount = 0;

    // Use a local copy of contacts to track changes during processing of the imported list
    // (to handle duplicates within the imported list itself)
    let currentPool = [...contacts];

    importedPayloads.forEach(payload => {
      const email = (payload.email || '').toLowerCase().trim();
      const phone = (payload.phone || '').trim();
      const company = (payload.company || '').trim();

      // Find existing match in current pool
      const existingIdx = currentPool.findIndex(c => 
        (c.email && c.email.toLowerCase().trim() === email) || 
        (c.phone && c.phone.trim() === phone && phone !== '')
      );

      if (existingIdx !== -1) {
        const existing = currentPool[existingIdx];
        if (existing.company.trim().toLowerCase() === company.toLowerCase()) {
          // Identical match (Email/Phone + Company) - Skip this one
          skippedIdenticalCount++;
        } else {
          // Match found but company is different - Update existing
          const updatedContact = { 
            ...existing, 
            ...payload, 
            updatedAt: new Date() 
          };
          currentPool[existingIdx] = updatedContact;
          
          // Track for DB update
          const updateIdx = contactsToUpdate.findIndex(u => u.id === existing.id);
          if (updateIdx !== -1) {
            contactsToUpdate[updateIdx].data = { ...payload, updatedAt: new Date() };
          } else {
            contactsToUpdate.push({
              id: existing.id,
              data: { ...payload, updatedAt: new Date() }
            });
          }
        }
      } else {
        // No match - Add as new
        const tempId = Math.random().toString(36).substring(2, 9) + Date.now().toString(36).substring(4);
        const newContact = {
          id: tempId,
          ...payload,
          ownerId: user.email || '',
          createdBy: user.displayName || 'Active Member',
          createdAt: new Date(),
          updatedAt: new Date()
        };
        currentPool.push(newContact);
        contactsToAdd.push(payload);
      }
    });

    // Optimistically update contacts state
    setContacts(currentPool);

    try {
      const batch = writeBatch(db);

      // Add new ones
      contactsToAdd.forEach(payload => {
        batch.add(collection(db, 'contacts'), {
          ...payload,
          ownerId: user.email,
          createdBy: user.displayName || 'Active Member',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      });

      // Update existing ones
      contactsToUpdate.forEach(item => {
        batch.update(doc(db, 'contacts', item.id), {
          ...item.data,
          updatedAt: serverTimestamp()
        });
      });

      await batch.commit();

      // Create activity logs
      const totalProcessed = contactsToAdd.length + contactsToUpdate.length;
      if (totalProcessed > 0) {
        await createActivityLog(
          "Bulk Import", 
          `${contactsToAdd.length} added, ${contactsToUpdate.length} updated (${skippedIdenticalCount} skipped duplicates)`, 
          'bulk_updated'
        );
      }

      showToast(
        'success', 
        `Import complete: ${contactsToAdd.length} new, ${contactsToUpdate.length} updated. ${skippedIdenticalCount} redundant entries skipped.`
      );
    } catch (error) {
      setContacts(originalList); // Rollback
      showToast('error', 'Import synchronization failed. Reverting changes.');
      console.error(error);
    }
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
    if ((view === 'admin' || view === 'admin-activity' || view === 'admin-users') && !isAdmin) {
      setView('dashboard');
      showToast('info', 'Access denied. Redirected silently to your workspace.');
    } else {
      setView(view);
    }
  };

  // Check if current user is redirected from unauthorized routes
  useEffect(() => {
    if ((currentView === 'admin' || currentView === 'admin-activity' || currentView === 'admin-users') && user && !isAdmin) {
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
      <div className="min-h-screen bg-slate-50 dark:bg-transparent flex flex-col items-center justify-center px-6 font-sans transition-colors duration-200">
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
      <div className="min-h-screen bg-slate-50 dark:bg-transparent flex flex-col justify-between font-sans transition-colors overflow-x-hidden relative">
        {/* Layer 1 — Ambient Glow Blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[15%] left-[-15%] w-[400px] md:w-[700px] h-[400px] md:h-[700px] rounded-full bg-blue-400/10 dark:bg-blue-600/10 blur-[90px] md:blur-[140px] ambient-blob-1" />
          <div className="absolute bottom-[10%] right-[-15%] w-[400px] md:w-[650px] h-[400px] md:h-[650px] rounded-full bg-emerald-400/5 dark:bg-indigo-600/8 blur-[90px] md:blur-[130px] ambient-blob-2" />
        </div>

        {/* Only theme toggle icon on top */}
        <div className="w-full max-w-7xl mx-auto px-6 py-5 flex justify-end relative z-10">
          <motion.button
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            onClick={handleToggleTheme}
            className="p-3 bg-white/40 dark:bg-slate-900/30 border border-slate-200/50 dark:border-white/5 rounded-full hover:bg-white/60 dark:hover:bg-slate-900/50 text-slate-600 dark:text-slate-300 transition-all cursor-pointer shadow-md backdrop-blur-md luxury-shimmer-sweep overflow-hidden"
            title={isDarkMode ? '🌞 Light View' : '🌙 Dark View'}
            id="theme-toggle-btn"
          >
            <motion.div
              initial={false}
              animate={{ rotate: isDarkMode ? 0 : 180 }}
              transition={{ type: "spring", stiffness: 200, damping: 10 }}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </motion.div>
          </motion.button>
        </div>

        {/* Core Hero Landing Space */}
        <main className="w-full max-w-3xl mx-auto px-6 py-8 md:py-16 flex flex-col items-center justify-center text-center flex-1 relative z-10">
          {/* Centered Block: Core value messaging & Secure Authentication controls */}
          <div className="w-full flex flex-col items-center">
            <span className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-500/10 mb-6 border border-blue-100/30 dark:border-blue-500/10 shadow-xs luxury-shimmer-sweep overflow-hidden">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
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
              className="p-8 md:p-10 rounded-[32px] w-full max-w-md relative overflow-hidden text-left login-glass-card luxury-shimmer-sweep"
              id="login-view-card"
            >
              {/* Top subtle visual accent bar (Thin premium edge light) */}
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-blue-500/20 via-blue-400 to-blue-500/20" />
              
              <span className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider block mb-4">
                To Use Referly
              </span>
              
              <AuthForm />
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
    <div className="min-h-screen bg-slate-50 dark:bg-transparent text-slate-800 dark:text-slate-100 font-sans transition-colors flex flex-col">
      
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 mb-24 lg:mb-12 flex-1 w-full pb-10">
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
              <div className="p-6 md:p-8 bg-gradient-to-r from-[#2563eb] to-[#4f46e5] dark:premium-gradient-bg rounded-[26px] text-white shadow-xl dark:hero-shadow flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
                {/* Visual texture/glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-400/20 dark:bg-blue-400/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                <div className="space-y-1.5 relative z-10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-200 dark:text-cyan-400 animate-pulse" />
                    <h2 className="text-2xl font-bold tracking-tight text-white shadow-sm">
                      Namaste, {user?.displayName?.split(' ')[0] || 'Member'}!
                    </h2>
                  </div>
                  <p className="text-sm text-blue-100 dark:text-blue-200/80 leading-relaxed max-w-xl font-medium">
                    {contacts.length === 0 
                      ? "Start building your personal CRM network by saving recruiters or company contacts."
                      : "Keep the momentum alive through meaningful connections across leading firms."}
                  </p>
                </div>
                
                {/* Floating summary cards */}
                <div className="flex gap-4 relative z-10">
                  <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-[22px] border border-white/20 dark:border-white/10 min-w-[120px] text-center select-none shadow-lg transition-transform hover:-translate-y-1 duration-300">
                    <span className="block text-3xl font-extrabold text-white">{contacts.length}</span>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-blue-100 dark:text-blue-200/70 mt-0.5">Total</span>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-[22px] border border-white/20 dark:border-white/10 min-w-[120px] text-center select-none shadow-lg transition-transform hover:-translate-y-1 duration-300">
                    <span className="block text-3xl font-extrabold text-emerald-300 dark:text-emerald-400">
                      {contacts.filter((c) => c.active).length}
                    </span>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-blue-100 dark:text-blue-200/70 mt-0.5">Active</span>
                  </div>
                </div>
              </div>

              {/* Filter panel & Search panel */}
              <div className="space-y-4 bg-white/60 dark:bg-transparent dark:premium-glass-card border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] backdrop-blur-md rounded-3xl p-6 shadow-sm flex-1 relative z-10 transition-all">
                
                {/* Search Bar - 60% prominent on desktop, expand effect */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="w-full md:max-w-[60%] flex-1 relative group">
                    <motion.div
                      whileFocus={{ scale: 1.02 }}
                      className="relative w-full"
                    >
                      <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search by name, email, or company name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`w-full h-12 pl-12 pr-14 bg-slate-50 dark:bg-black/20 text-sm rounded-2xl outline-none border ${isDebouncing ? 'shimmer-border' : 'border-slate-200 dark:border-white/5'} focus:border-[#2563eb] dark:focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/[0.08] dark:focus:ring-blue-500/10 dark:text-slate-100 transition-all font-sans shadow-inner dark:shadow-black/20`}
                        id="search-input-field"
                      />
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-450 dark:text-slate-400" />
                      <div className="absolute inset-y-0 right-3 flex items-center gap-2">
                        <AnimatePresence>
                          {searchQuery && (
                            <motion.button
                              key="clear-search"
                              initial={{ opacity: 0, x: 5, scale: 0.8 }}
                              animate={{ opacity: 1, x: 0, scale: 1 }}
                              exit={{ opacity: 0, x: 5, scale: 0.8 }}
                              transition={{ duration: 0.2, ease: "easeOut" }}
                              onClick={() => {
                                setSearchQuery('');
                                searchInputRef.current?.focus();
                              }}
                              className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 rounded-md text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors cursor-pointer"
                              title="Clear search"
                            >
                              <X className="w-3.5 h-3.5" />
                            </motion.button>
                          )}
                        </AnimatePresence>
                        <span className="hidden sm:inline-flex px-2 py-0.5 rounded-[6px] border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 text-[10px] font-bold text-slate-400 dark:text-slate-500 font-mono tracking-wider shadow-sm backdrop-blur-md">
                          ⌘K
                        </span>
                      </div>
                    </motion.div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Export / Download Trigger */}
                    <button
                      onClick={handleCSVExport}
                      disabled={isExporting}
                      className="h-12 px-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-transparent dark:premium-btn-secondary text-slate-700 dark:text-slate-200 text-sm font-semibold flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                      id="export-contacts-dashboard-btn"
                    >
                      {isExporting ? (
                        <>
                          <div className="w-5 h-5 rounded-full border-2 border-slate-400 border-t-slate-700 animate-spin" />
                          <span className="hidden sm:inline">Exporting...</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-5 h-5" />
                          <span className="hidden sm:inline">{selectedContactIds.size > 0 ? 'Export Selected' : 'Export All'}</span>
                        </>
                      )}
                    </button>
                    {/* Import Contacts Trigger */}
                    {user && (
                      <button
                        onClick={() => setIsImportModalOpen(true)}
                        className="h-12 px-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-transparent dark:premium-btn-secondary text-slate-700 dark:text-slate-200 text-sm font-semibold flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer animate-fade-in"
                        id="import-contacts-dashboard-btn"
                      >
                        <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        <span className="hidden sm:inline">Import CSV</span>
                      </button>
                    )}
                    {/* Add Contact Trigger */}
                    <button
                      onClick={handleOpenCreate}
                      className="h-12 px-6 rounded-2xl bg-[#2563eb] text-white dark:premium-btn-primary text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                      id="create-contact-dashboard-btn"
                    >
                      <Plus className="w-5 h-5" />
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

                  {/* Mobile < 640px Card list layout with sorting control */}
                  <div className="block sm:hidden mb-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-3 flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                        <ArrowUpDown className="w-3.5 h-3.5" />
                        <span>Sort By:</span>
                      </div>
                      
                      <div className="flex gap-1.5">
                        <select 
                          value={sortField}
                          onChange={(e) => setSortField(e.target.value as any)}
                          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                        >
                          <option value="name">Name</option>
                          <option value="company">Company</option>
                        </select>
                        
                        <button
                          onClick={() => setSortAsc(!sortAsc)}
                          className="p-1 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1"
                        >
                          {sortAsc ? 'ASC' : 'DESC'}
                          {sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="block sm:hidden space-y-4" id="contacts-mobile-grid">
                    <AnimatePresence mode="popLayout">
                      {paginatedContacts.map((contact, index) => {
                        const isExpanded = expandedCardIds.has(contact.id);
                        return (
                          <motion.div
                            key={contact.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.25, delay: index * 0.04 }}
                            layout
                            className={`p-5 xl:p-6 border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] bg-white/60 dark:bg-transparent dark:premium-glass-card rounded-[24px] shadow-sm hover:shadow-xl dark:shadow-2xl transition-all duration-300 ease-out hover:-translate-y-1 backdrop-blur-md relative ${
                              flashingRowId === contact.id ? 'animate-pulse-green scale-[1.01]' : ''
                            }`}
                            id={`mobile-card-${contact.id}`}
                          >
                          <div className="flex items-start justify-between">
                            <div
                              onClick={() => handleToggleCardExpand(contact.id)}
                              className="flex-1 cursor-pointer pr-4"
                            >
                              {contact.company && (
                                <div className="flex mb-2 flex-wrap">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFilterCompany(filterCompany === contact.company ? 'all' : contact.company);
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all cursor-pointer shadow-sm backdrop-blur-sm ${
                                      filterCompany === contact.company
                                        ? 'bg-blue-600 border border-blue-500 text-white shadow-blue-500/20'
                                        : 'bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-[#2563eb] dark:hover:text-[#38bdf8] hover:border-blue-200 dark:hover:border-blue-500/30'
                                    }`}
                                    title={`Filter to show colleagues from ${contact.company}`}
                                  >
                                    <span className="text-[10px] opacity-80">🏢</span>
                                    <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                                  </button>
                                </div>
                              )}
                              <div className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center flex-wrap gap-2 leading-tight">
                                <HighlightText text={contact.name} highlight={debouncedSearchQuery} />
                                {contact.linkedin ? (
                                  <a
                                    href={contact.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center justify-center text-[9px] text-[#0a66c2] dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-800/40 px-2 py-0.5 rounded-full font-sans font-bold gap-1 border border-blue-200 dark:border-blue-700/50 shadow-sm uppercase tracking-wider transition-colors cursor-pointer"
                                    title="LinkedIn Profile"
                                  >
                                    in
                                  </a>
                                ) : null}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                                <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                              </div>
                            </div>

                            {/* Actions Right */}
                            <div className="flex items-center gap-1 shrink-0">
                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => handleOpenEdit(contact)}
                                    className="p-2 text-slate-400 hover:text-[#2563eb] rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-white/10 dark:hover:bg-white/5 transition-colors"
                                    id={`mobile-card-edit-${contact.id}`}
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleOpenDeleteConfirm(contact)}
                                    className="p-2 text-slate-400 hover:text-red-500 rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-white/10 dark:hover:bg-white/5 transition-colors"
                                    id={`mobile-card-delete-${contact.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Static Display of Key Items on Mobile Card */}
                          <div className="mt-4 grid grid-cols-2 gap-3 text-xs border-t border-slate-100 dark:border-white/5 pt-4">
                            <div className="flex flex-col gap-1">
                              <span className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-mono font-semibold">Email</span>
                              <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                                <span className="truncate select-all text-sm">{contact.email}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(contact.email, 'Email address')}
                                  className="p-1 text-slate-400 hover:text-[#2563eb] rounded-md hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                                >
                                  {lastCopiedEmail === contact.email ? (
                                    <span className="text-[10px] text-emerald-500 font-bold">✓</span>
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 items-end">
                              <span className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-mono font-semibold">Status</span>
                              <button
                                onClick={() => handleToggleActive(contact)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                                  contact.active
                                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20'
                                    : 'bg-slate-50 dark:bg-white/5 text-slate-500 border border-slate-200/50 dark:border-white/10'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${contact.active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-slate-400'}`} />
                                {contact.active ? 'Active' : 'Inactive'}
                              </button>
                            </div>
                          </div>

                          {/* Public Feedback Buttons */}
                          <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-3 text-xs">
                            <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 dark:text-slate-500 font-semibold">Feedback</span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleFeedback(contact, 'up')}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all border text-[11px] font-medium cursor-pointer shadow-sm ${
                                  contact.votedUsers?.[user?.email || ''] === 'up'
                                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-white dark:bg-transparent border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                                }`}
                              >
                                <span>👍</span>
                                <span>{contact.thumbsUpCount || 0}</span>
                              </button>
                              <button
                                onClick={() => handleFeedback(contact, 'down')}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all border text-[11px] font-medium cursor-pointer shadow-sm ${
                                  contact.votedUsers?.[user?.email || ''] === 'down'
                                    ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400'
                                    : 'bg-white dark:bg-transparent border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                                }`}
                              >
                                <span>👎</span>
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
                                className="overflow-hidden border-t border-slate-100 dark:border-white/5 mt-4 pt-4 text-xs space-y-3"
                              >
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <span className="block text-[10px] uppercase font-mono tracking-widest text-slate-400 dark:text-slate-500 mb-1 font-semibold">Formal Name</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                                      {contact.fullName}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block text-[10px] uppercase font-mono tracking-widest text-slate-400 dark:text-slate-500 mb-1 font-semibold">Phone</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm font-mono">
                                      {contact.phone || '—'}
                                    </span>
                                  </div>
                                </div>

                                {isAdmin && (
                                  <div className="grid grid-cols-1 gap-2 pt-2">
                                    <div>
                                      <span className="block text-[10px] uppercase font-mono tracking-widest text-slate-400 dark:text-slate-500 mb-1 font-semibold">Contributor</span>
                                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate block">
                                        {contact.createdBy}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Quick expand button footer */}
                          <button
                            onClick={() => handleToggleCardExpand(contact.id)}
                            className="w-full mt-3 pt-2 pb-1 flex items-center justify-center gap-1.5 text-[11px] uppercase font-bold tracking-widest text-slate-400 hover:text-[#2563eb] dark:hover:text-[#38bdf8] transition-colors cursor-pointer"
                          >
                            <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </motion.div>
                      );
                    })}
                    </AnimatePresence>
                  </div>

                  {/* Tablet/Desktop Hybrid Grid & Sticky Table View */}
                  <div className="hidden sm:block border border-slate-150 dark:border-white/5 bg-white dark:bg-transparent dark:premium-glass-card rounded-[28px] overflow-hidden shadow-sm dark:shadow-2xl" id="contacts-table-layout">
                    <div className="overflow-x-auto max-h-[680px] overflow-y-auto custom-scrollbar">
                      <table className="w-full text-left border-collapse table-auto">
                        <thead className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-900/80 backdrop-blur-xl shadow-sm border-b border-slate-100 dark:border-white/5">
                          <tr className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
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
                            <th className="py-4 px-4 text-center">Status</th>
                            <th className="py-4 px-4 text-center">Community Feedback</th>
                            <th className="py-4 px-4">Email Address</th>
                            <th className="py-4 px-4">Phone (🇮🇳)</th>
                            {isAdmin && <th className="py-4 px-4 text-right">Actions</th>}
                          </tr>
                        </thead>
                        <motion.tbody 
                          key={`${filterCompany}-${debouncedSearchQuery}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.3 }}
                          className="divide-y divide-slate-100 dark:divide-white/5 font-sans text-sm"
                        >
                          <AnimatePresence mode="popLayout">
                            {paginatedContacts.map((contact, index) => (
                              <motion.tr
                                layout
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                transition={{ 
                                  duration: 0.25, 
                                  delay: index * 0.03,
                                  opacity: { duration: 0.2 }
                                }}
                                key={contact.id}
                                className={`group transition-all duration-300 ease-out hover:bg-slate-50/90 dark:hover:bg-white/5 ${
                                  selectedContactIds.has(contact.id) ? 'selected-row bg-blue-50/45 dark:bg-white/10' : ''
                                } ${
                                  flashingRowId === contact.id ? 'animate-pulse-green relative z-10' : ''
                                }`}
                                id={`table-row-${contact.id}`}
                              >
                                <td className="pt-4 pb-2 px-4">
                                  <input
                                    type="checkbox"
                                    checked={selectedContactIds.has(contact.id)}
                                    onChange={() => handleToggleRowSelection(contact.id)}
                                    className="w-4 h-4 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb] cursor-pointer"
                                    id={`row-select-checkbox-${contact.id}`}
                                  />
                                </td>
                                <td className="pt-4 pb-2 px-4 font-bold text-slate-805 dark:text-slate-100">
                                  <div className="flex flex-col gap-1.5 justify-start items-start">
                                    {contact.company && (
                                      <div className="flex flex-wrap">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setFilterCompany(filterCompany === contact.company ? 'all' : contact.company);
                                          }}
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all cursor-pointer shadow-sm backdrop-blur-sm ${
                                            filterCompany === contact.company
                                              ? 'bg-blue-600 border border-blue-500 text-white shadow-blue-500/20'
                                              : 'bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-[#2563eb] dark:hover:text-[#38bdf8] hover:border-blue-200 dark:hover:border-blue-500/30'
                                          }`}
                                          title={`Filter to show colleagues from ${contact.company}`}
                                        >
                                          <span className="text-[10px] opacity-80">🏢</span>
                                          <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                                        </button>
                                      </div>
                                    )}
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <HighlightText text={contact.name} highlight={debouncedSearchQuery} />
                                      {contact.linkedin ? (
                                        <a
                                          href={contact.linkedin}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => e.stopPropagation()}
                                          className="inline-flex items-center justify-center text-[9px] text-[#0a66c2] dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-800/40 px-2 py-0.5 rounded-full font-sans font-bold gap-1 border border-blue-200 dark:border-blue-700/50 shadow-sm uppercase tracking-wider transition-colors cursor-pointer"
                                          title="LinkedIn Profile"
                                        >
                                          in
                                        </a>
                                      ) : null}
                                    </div>
                                  </div>
                                </td>
                                <td className="pt-4 pb-2 px-4 text-slate-600 dark:text-slate-300">
                                  {contact.fullName}
                                </td>
                                <td className="pt-4 pb-2 px-4 font-semibold text-slate-700 dark:text-slate-205">
                                  <HighlightText text={contact.company} highlight={debouncedSearchQuery} />
                                </td>
                                
                                {/* Status Toggle Switch */}
                                <td className="pt-4 pb-2 px-4 text-center">
                                  <div className="flex items-center justify-center gap-2.5">
                                    {/* Minimal toggle switch for active recruiter */}
                                    {isAdmin && (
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
                                    )}
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest transition-all shadow-sm ${
                                      contact.active
                                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-250/50 dark:border-emerald-500/20'
                                        : 'bg-slate-50 dark:bg-white/5 text-slate-500 border border-slate-205/50 dark:border-white/10'
                                    }`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${contact.active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-slate-400'}`} />
                                      {contact.active ? 'Active' : 'Inactive'}
                                    </span>
                                  </div>
                                </td>

                                {/* Community Feedback rating buttons */}
                                <td className="pt-4 pb-2 px-4 text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    <button
                                      onClick={() => handleFeedback(contact, 'up')}
                                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all border text-[11px] font-medium cursor-pointer shadow-sm ${
                                        contact.votedUsers?.[user?.email || ''] === 'up'
                                          ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                          : 'bg-white dark:bg-transparent border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                                      }`}
                                      title="Active / Responsive contact (thumbs up)"
                                    >
                                      <ThumbsUp className="w-3.5 h-3.5" />
                                      <span>{contact.thumbsUpCount || 0}</span>
                                    </button>
                                    <button
                                      onClick={() => handleFeedback(contact, 'down')}
                                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all border text-[11px] font-medium cursor-pointer shadow-sm ${
                                        contact.votedUsers?.[user?.email || ''] === 'down'
                                          ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400'
                                          : 'bg-white dark:bg-transparent border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                                      }`}
                                      title="Inactive / Unresponsive contact (thumbs down)"
                                    >
                                      <ThumbsDown className="w-3.5 h-3.5" />
                                      <span>{contact.thumbsDownCount || 0}</span>
                                    </button>
                                  </div>
                                </td>

                                {/* Copyable Email item with micro-interaction */}
                                <td className="pt-4 pb-2 px-4">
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

                                <td className="pt-4 pb-2 px-4 whitespace-nowrap font-mono text-xs text-slate-500 dark:text-slate-400">
                                  {contact.phone || '—'}
                                </td>

                                {/* Hover visible Actions: Edit and Delete buttons */}
                                {isAdmin && (
                                  <td className="pt-4 pb-2 px-4 text-right">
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
                              </motion.tr>
                            ))}
                          </AnimatePresence>
                        </motion.tbody>
                      </table>
                    </div>
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-transparent dark:premium-glass-card border border-slate-100 dark:border-white/5 rounded-[26px] shadow-sm dark:shadow-xl mt-6 select-none relative overflow-hidden">
                      <div className="flex flex-1 justify-between sm:hidden">
                        <button
                          onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-4 py-2 border border-slate-200 dark:border-white/10 text-xs font-bold uppercase tracking-widest rounded-xl text-slate-700 dark:text-slate-300 bg-white/50 dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:pointer-events-none cursor-pointer transition-colors shadow-sm"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="relative ml-2 inline-flex items-center px-4 py-2 border border-slate-200 dark:border-white/10 text-xs font-bold uppercase tracking-widest rounded-xl text-slate-700 dark:text-slate-300 bg-white/50 dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:pointer-events-none cursor-pointer transition-colors shadow-sm"
                        >
                          Next
                        </button>
                      </div>
                      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs text-slate-550 dark:text-slate-400 font-medium tracking-wide">
                            Showing <span className="font-bold text-slate-800 dark:text-white">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to <span className="font-bold text-slate-800 dark:text-white">{Math.min(currentPage * ITEMS_PER_PAGE, processedContacts.length)}</span> of <span className="font-bold text-slate-800 dark:text-white">{processedContacts.length}</span> entries
                          </p>
                        </div>
                        <div>
                          <nav className="isolate inline-flex -space-x-px rounded-xl border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden" aria-label="Pagination">
                            <button
                              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                              disabled={currentPage === 1}
                              className="relative inline-flex items-center px-4 py-2 text-slate-400 border-r border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed hover:text-slate-600 dark:text-slate-300 cursor-pointer text-xs font-bold tracking-widest uppercase transition-all"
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
                                  className={`relative inline-flex items-center px-4 py-2 text-xs font-bold focus:z-25 border-r border-slate-100 dark:border-white/5 cursor-pointer transition-all ${
                                    isCurrent
                                      ? 'bg-blue-600 dark:bg-blue-600 text-white shadow-[0_0_12px_rgba(37,99,235,0.4)]'
                                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                                  }`}
                                >
                                  {pageNum}
                                </button>
                              );
                            })}
                            <button
                              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                              disabled={currentPage === totalPages}
                              className="relative inline-flex items-center px-4 py-2 text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed hover:text-slate-600 dark:text-slate-300 cursor-pointer text-xs font-bold tracking-widest uppercase transition-all"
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



          {/* View Tab: Profile */}
          {currentView === 'profile' && (
            <motion.div
              key="profile-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Profile user={user} onSignOut={handleSignOut} />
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
              {/* Header and sub-tab selection container */}
              <div className="bg-white dark:bg-transparent dark:premium-glass-card shadow-sm dark:shadow-[0_10px_35px_rgba(0,0,0,0.28)] backdrop-blur-xl border border-slate-100 dark:border-[rgba(255,255,255,0.06)] rounded-[32px] p-4 sm:p-8">
                
                {/* Admin Portal Command Center Header */}
                <div className="relative mb-6 overflow-hidden rounded-[24px] bg-slate-50 dark:bg-[#0A1224] border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] p-6 sm:p-8 shadow-sm">
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <div className="flex items-center gap-3 mb-2.5">
                         <ShieldAlert className="w-6 h-6 text-[#2563eb]" />
                         <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-sans tracking-tight">
                           Admin Command Center
                         </h2>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono tracking-wide max-w-xl leading-relaxed">
                        Centralized infrastructure for community routing, global workspace security, and real-time operational analytics.
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                       <button
                         onClick={() => setAdminSubTab('users')}
                         title="Manage User Accounts"
                         className={`border px-4 py-3 rounded-2xl flex flex-col items-center justify-center min-w-[110px] shadow-sm cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                           adminSubTab === 'users'
                             ? 'bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-400 font-bold'
                             : 'bg-white dark:bg-[#0D1730] border-slate-200 dark:border-[rgba(255,255,255,0.06)] text-slate-800 dark:text-white'
                         }`}
                       >
                         <span className="text-xs text-slate-400 dark:text-slate-500 font-mono font-semibold uppercase tracking-wider mb-1">Users</span>
                         <span className="text-xl font-extrabold">{adminStats?.totalUsers || 0}</span>
                       </button>
                       <button
                         onClick={() => setAdminSubTab('analytics')}
                         title="View Analytics Dashboard"
                         className={`border px-4 py-3 rounded-2xl flex flex-col items-center justify-center min-w-[110px] shadow-sm cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                           adminSubTab === 'analytics'
                             ? 'bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-400 font-bold'
                             : 'bg-white dark:bg-[#0D1730] border-slate-200 dark:border-[rgba(255,255,255,0.06)] text-slate-800 dark:text-white'
                         }`}
                       >
                         <span className="text-xs text-slate-400 dark:text-slate-500 font-mono font-semibold uppercase tracking-wider mb-1">Contacts</span>
                         <span className="text-xl font-extrabold">{contacts.length}</span>
                       </button>
                    </div>
                  </div>
                  
                  {/* Glowing Ambient Backdrop */}
                  <div className="absolute right-0 top-0 w-96 h-full bg-gradient-to-l from-[#2563eb]/10 via-[#2563eb]/5 to-transparent pointer-events-none mix-blend-screen" />
                </div>

                {/* Sub Tab Navigation */}
                <div className="flex border-b border-slate-200 dark:border-white/5">
                  <button
                    onClick={() => setAdminSubTab('analytics')}
                    className={`pb-4 px-6 text-sm font-semibold relative transition-all cursor-pointer ${
                      adminSubTab === 'analytics'
                        ? 'text-blue-600 dark:text-blue-400 font-bold'
                        : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                    }`}
                  >
                    <span>System Analytics</span>
                    {adminSubTab === 'analytics' && (
                      <motion.div
                        layoutId="adminActiveSubTab"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-600 dark:bg-blue-400"
                      />
                    )}
                  </button>
                  <button
                    onClick={() => setAdminSubTab('users')}
                    className={`pb-4 px-6 text-sm font-semibold relative transition-all cursor-pointer ${
                      adminSubTab === 'users'
                        ? 'text-blue-600 dark:text-blue-400 font-bold'
                        : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                    }`}
                  >
                    <span>User Accounts</span>
                    {adminSubTab === 'users' && (
                      <motion.div
                        layoutId="adminActiveSubTab"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-600 dark:bg-blue-400"
                      />
                    )}
                  </button>
                </div>

              </div>

              {adminSubTab === 'analytics' && (
                <>
                  {/* SIBLING Glass Card containing active user signup and creations charts */}
                  <div className="bg-white dark:bg-transparent dark:premium-glass-card shadow-sm dark:shadow-[0_10px_35px_rgba(0,0,0,0.28)] backdrop-blur-xl border border-slate-100 dark:border-[rgba(255,255,255,0.06)] rounded-[32px] p-4 sm:p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
                      {/* Left Column: Contact Creation Activity (Last 7 Days) */}
                  <div className="border border-slate-100 dark:border-[rgba(255,255,255,0.06)] p-5 rounded-2xl bg-white dark:bg-[#0A1224] shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 font-sans tracking-tight">
                      Contact Creation Activity
                    </h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono uppercase tracking-widest mb-6">Last 7 Days</p>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={(() => {
                            const days = [...Array(7)].map((_, i) => {
                              const d = new Date();
                              d.setDate(d.getDate() - i);
                              return d.toISOString().split('T')[0];
                            }).reverse();
                            return days.map(day => ({
                              date: day.split('-').slice(1).join('/'),
                              count: contacts.filter(c => new Date(c.createdAt || Date.now()).toISOString().split('T')[0] === day).length
                            }));
                          })()}
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#3b82f6" />
                              <stop offset="100%" stopColor="#1d4ed8" />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis dataKey="date" tick={{fontSize: 10, fill: '#64748b'}} tickLine={false} axisLine={false} tickMargin={10} />
                          <YAxis tick={{fontSize: 10, fill: '#64748b'}} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0D1730', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', color: '#fff' }}
                            itemStyle={{ color: '#60a5fa', fontWeight: 'bold' }}
                            cursor={{fill: 'rgba(255,255,255,0.02)'}}
                          />
                          <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Right Column: User Signups Growth (Last 7 Days) */}
                  <div className="border border-slate-100 dark:border-[rgba(255,255,255,0.06)] p-5 rounded-2xl bg-white dark:bg-[#0A1224] shadow-sm">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 font-sans tracking-tight">
                        User Registrations Growth
                      </h3>
                      {isAdminStatsLoading && (
                        <span className="text-[10px] lowercase text-emerald-500 font-sans flex items-center gap-1.5 font-normal">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> syncing
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono uppercase tracking-widest mb-6">Last 7 Days</p>
                    <div className="h-56">
                      {adminStats ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={adminStats.signupHistory.map(d => ({...d, date: d.date.split('-').slice(1).join('/')}))} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                            <defs>
                              <linearGradient id="userSignupGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" stopOpacity={0.4}/>
                                <stop offset="100%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis dataKey="date" tick={{fontSize: 10, fill: '#64748b'}} tickLine={false} axisLine={false} tickMargin={10} />
                            <YAxis tick={{fontSize: 10, fill: '#64748b'}} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0D1730', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', color: '#fff' }}
                              itemStyle={{ color: '#34d399', fontWeight: 'bold' }}
                              cursor={{stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '3 3'}}
                            />
                            <Area type="monotone" dataKey="count" name="Signups" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#userSignupGrad)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 dark:text-slate-500 font-mono">
                          {isAdminStatsLoading ? "Analyzing database metrics..." : "No signup metrics statistics loaded"}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Engagement Metrics (NEW) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0A1224] border border-slate-100 dark:border-[rgba(255,255,255,0.06)] shadow-sm">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest mb-1.5">New Signups</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-emerald-400">{adminStats?.recentUsers?.length || 0}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0A1224] border border-slate-100 dark:border-[rgba(255,255,255,0.06)] shadow-sm">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest mb-1.5">Contributors</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-blue-400">{new Set(contacts.map((c) => c.ownerId)).size}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0A1224] border border-slate-100 dark:border-[rgba(255,255,255,0.06)] shadow-sm">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest mb-1.5">Positive Votes</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-teal-400">{contacts.reduce((acc, c) => acc + (c.thumbsUpCount || 0), 0)}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0A1224] border border-slate-100 dark:border-[rgba(255,255,255,0.06)] shadow-sm">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest mb-1.5">Negative Votes</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-rose-400">{contacts.reduce((acc, c) => acc + (c.thumbsDownCount || 0), 0)}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#0A1224] border border-slate-100 dark:border-[rgba(255,255,255,0.06)] shadow-sm col-span-2 sm:col-span-1 border-emerald-500/10 dark:border-emerald-500/20">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest mb-1.5">Active Contacts</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-[#34d399]">{contacts.filter(c => c.active).length}</span>
                  </div>
                </div>

                {/* Additional Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6 mb-8">
                  {/* Active vs Inactive Recruiters */}
                  <div className="border border-slate-100 dark:border-[rgba(255,255,255,0.06)] p-5 rounded-2xl bg-white dark:bg-[#0A1224] shadow-sm lg:col-span-1">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 font-sans tracking-tight">
                      Contact Status
                    </h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono uppercase tracking-widest mb-6">Active vs Stale</p>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'Active', value: contacts.filter(c => c.active).length, fill: '#34d399' },
                              { name: 'Stale', value: contacts.filter(c => !c.active).length, fill: '#475569' }
                            ]}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0D1730', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', color: '#fff' }}
                            itemStyle={{ fontWeight: 'bold' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Top Contributing Users */}
                  <div className="border border-slate-100 dark:border-[rgba(255,255,255,0.06)] p-5 rounded-2xl bg-white dark:bg-[#0A1224] shadow-sm lg:col-span-2">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 font-sans tracking-tight">
                      Top Contributors
                    </h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono uppercase tracking-widest mb-6">Directory Submissions</p>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={(() => {
                            const userCounts: Record<string, number> = {};
                            contacts.forEach(c => {
                              userCounts[c.ownerId] = (userCounts[c.ownerId] || 0) + 1;
                            });
                            return Object.entries(userCounts)
                              .sort((a,b) => b[1] - a[1])
                              .slice(0, 5)
                              .map(([email, count]) => ({
                                name: email.split('@')[0], 
                                submissions: count 
                              }));
                          })()}
                          layout="vertical"
                          margin={{ top: 0, right: 30, left: 30, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={true} vertical={false} />
                          <XAxis type="number" tick={{fontSize: 10, fill: '#64748b'}} tickLine={false} axisLine={false} />
                          <YAxis type="category" dataKey="name" tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}} tickLine={false} axisLine={false} width={100} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0D1730', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', color: '#fff' }}
                            itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                            cursor={{fill: 'rgba(255,255,255,0.02)'}}
                          />
                          <Bar dataKey="submissions" fill="#818cf8" radius={[0, 4, 4, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>

              {/* Company Ecosystem Stats Map */}
              <CompanyTreemap contacts={contacts} />

              {/* Contributor List Grid */}
              <div className="bg-white dark:bg-transparent dark:premium-glass-card backdrop-blur-xl border border-slate-100 dark:border-white/5 rounded-[32px] p-8 shadow-sm dark:shadow-2xl mb-8">
                <h3 className="text-xl font-bold text-slate-850 dark:text-white mb-6 font-sans tracking-tight">
                  Directory Contribution Overview
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/5 py-2 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest font-mono">
                        <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Operator Email</th>
                        <th className="py-4 px-4 text-center bg-slate-50/50 dark:bg-[#0A1224]/50">Contacts Added</th>
                        <th className="py-4 px-4 text-center bg-slate-50/50 dark:bg-[#0A1224]/50">Active Recruits</th>
                        <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Auth Class</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-sm">
                      {(() => {
                        const allContributors = Array.from(new Set(contacts.map((c) => c.ownerId)));
                        const paginatedContributors = allContributors.slice((adminContribPage - 1) * ADMIN_TABLE_ITEMS_PER_PAGE, adminContribPage * ADMIN_TABLE_ITEMS_PER_PAGE);
                        return paginatedContributors.map((email) => {
                          const count = contacts.filter((c) => c.ownerId === email).length;
                          const activeCount = contacts.filter((c) => c.ownerId === email && c.active).length;
                          const isUserAdmin = email === 'naveenjujarayjob@gmail.com';
                          return (
                            <tr key={email} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                              <td className="py-4 px-4 font-mono font-medium text-slate-705 dark:text-slate-300">
                                {email}
                              </td>
                              <td className="py-4 px-4 text-center font-bold text-slate-850 dark:text-slate-100">
                                {count}
                              </td>
                              <td className="py-4 px-4 text-center text-emerald-600 dark:text-emerald-400 font-bold">
                                {activeCount}
                              </td>
                              <td className="py-4 px-4">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                                  isUserAdmin 
                                    ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/20 shadow-sm'
                                    : 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10 shadow-sm'
                                }`}>
                                  {isUserAdmin ? 'System Admin' : 'Community'}
                                </span>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                  
                  {/* Pagination Footer */}
                  {(() => {
                    const allContributors = Array.from(new Set(contacts.map((c) => c.ownerId)));
                    const contribTotalPages = Math.ceil(allContributors.length / ADMIN_TABLE_ITEMS_PER_PAGE);
                    if (contribTotalPages <= 1) return null;
                    return (
                      <div className="border-t border-slate-100 dark:border-white/5 p-4 flex items-center justify-between text-xs mt-2 bg-slate-50/30 dark:bg-white/5 rounded-b-[24px]">
                        <div className="text-slate-500 dark:text-slate-400 tracking-wide">
                          Showing <span className="font-semibold text-slate-700 dark:text-white">{((adminContribPage - 1) * ADMIN_TABLE_ITEMS_PER_PAGE) + 1}</span> to <span className="font-semibold text-slate-700 dark:text-white">{Math.min(adminContribPage * ADMIN_TABLE_ITEMS_PER_PAGE, allContributors.length)}</span> of <span className="font-semibold text-slate-700 dark:text-white">{allContributors.length}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setAdminContribPage(p => Math.max(1, p - 1))}
                            disabled={adminContribPage === 1}
                            className="p-1 rounded bg-white dark:bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="px-2 font-mono text-slate-600 dark:text-slate-400 font-medium">
                            {adminContribPage} / {contribTotalPages}
                          </span>
                          <button
                            onClick={() => setAdminContribPage(p => Math.min(contribTotalPages, p + 1))}
                            disabled={adminContribPage === contribTotalPages}
                            className="p-1 rounded bg-white dark:bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* New User Registrations List (Past 7 Days) */}
              <div className="bg-white dark:bg-transparent dark:premium-glass-card backdrop-blur-xl border border-slate-100 dark:border-white/5 rounded-[32px] p-8 shadow-sm dark:shadow-2xl mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-slate-850 dark:text-white font-sans tracking-tight flex items-center gap-2">
                      <UserPlus className="w-5 h-5 text-emerald-500" />
                      <span>New Registrations</span>
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Details of community members who created accounts within the past 7 days
                    </p>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shadow-sm bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 dark:text-emerald-400 font-mono self-start sm:self-center tracking-widest">
                    {adminStats?.recentUsers?.length ?? 0} NEW SIGNUPS
                  </span>
                </div>

                <div className="overflow-x-auto">
                  {isAdminStatsLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center space-y-3">
                      <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-blue-600 animate-spin" />
                      <p className="text-xs text-slate-400 font-mono">Fetching latest directories...</p>
                    </div>
                  ) : !adminStats || adminStats.recentUsers.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-slate-200 dark:border-white/10 rounded-2xl bg-slate-50/20 dark:bg-white/5">
                      <Calendar className="w-8 h-8 text-slate-350 dark:text-slate-605 mx-auto mb-2" />
                      <h4 className="text-sm font-semibold text-slate-705 dark:text-slate-300">No Signups Found</h4>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">
                        No community members have registered accounts in the last 7 days.
                      </p>
                    </div>
                  ) : (
                    (() => {
                      const regTotalPages = Math.ceil(adminStats.recentUsers.length / ADMIN_TABLE_ITEMS_PER_PAGE);
                      const paginatedUsers = adminStats.recentUsers.slice((adminRegPage - 1) * ADMIN_TABLE_ITEMS_PER_PAGE, adminRegPage * ADMIN_TABLE_ITEMS_PER_PAGE);
                      
                      return (
                        <>
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-100 dark:border-white/5 py-2 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest font-mono">
                                <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">User</th>
                                <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Email</th>
                                <th className="py-4 px-4 text-center bg-slate-50/50 dark:bg-[#0A1224]/50">Referral Code</th>
                                <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Registration Date</th>
                                <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Last Activity</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-sm">
                              {paginatedUsers.map((rUser) => {
                                const dateVal = new Date(rUser.createdAt);
                                const relativeString = (() => {
                                  const diff = Date.now() - dateVal.getTime();
                                  const diffDays = Math.floor(diff / (24 * 3600000));
                                  if (diffDays === 0) return 'Today';
                                  if (diffDays === 1) return 'Yesterday';
                                  return `${diffDays} days ago`;
                                })();

                                const formattedDate = dateVal.toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                });

                                const initials = rUser.name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .toUpperCase()
                                  .substring(0, 2);

                                const loginRelative = rUser.lastLogin 
                                  ? (() => {
                                      const loginDiff = Date.now() - new Date(rUser.lastLogin).getTime();
                                      if (loginDiff < 60000 * 5) return 'Just now';
                                      if (loginDiff < 3600000) return `${Math.floor(loginDiff / 60000)}m ago`;
                                      if (loginDiff < 86400000) return `${Math.floor(loginDiff / 3600000)}h ago`;
                                      return new Date(rUser.lastLogin).toLocaleDateString();
                                    })()
                                  : 'Never';

                                return (
                                  <tr key={rUser.id} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                                    <td className="py-4 px-4 flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold flex items-center justify-center border border-blue-200/50 dark:border-blue-500/20 shadow-sm">
                                        {initials || '??'}
                                      </div>
                                      <span className="font-bold text-slate-850 dark:text-slate-100">
                                        {rUser.name}
                                      </span>
                                    </td>
                                    <td className="py-4 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                                      {rUser.email}
                                    </td>
                                    <td className="py-4 px-4 text-center font-mono font-bold text-indigo-600 dark:text-indigo-400 text-xs">
                                      <span className="bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded border border-indigo-100 dark:border-indigo-500/20">
                                        {rUser.referralCode}
                                      </span>
                                    </td>
                                    <td className="py-4 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                                      <div className="font-medium">{formattedDate}</div>
                                      <div className="text-[10px] text-slate-400">({relativeString})</div>
                                    </td>
                                    <td className="py-4 px-4 text-xs font-mono">
                                      <span className={rUser.lastLogin ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400 dark:text-slate-500"}>
                                        {loginRelative}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>

                          {/* Pagination Footer */}
                          {regTotalPages > 1 && (
                            <div className="border-t border-slate-100 dark:border-white/5 p-4 flex items-center justify-between text-xs mt-2 bg-slate-50/30 dark:bg-white/5 rounded-b-[24px]">
                              <div className="text-slate-500 dark:text-slate-400 tracking-wide">
                                Showing <span className="font-semibold text-slate-700 dark:text-white">{((adminRegPage - 1) * ADMIN_TABLE_ITEMS_PER_PAGE) + 1}</span> to <span className="font-semibold text-slate-700 dark:text-white">{Math.min(adminRegPage * ADMIN_TABLE_ITEMS_PER_PAGE, adminStats.recentUsers.length)}</span> of <span className="font-semibold text-slate-700 dark:text-white">{adminStats.recentUsers.length}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => setAdminRegPage(p => Math.max(1, p - 1))}
                                  disabled={adminRegPage === 1}
                                  className="p-1 rounded bg-white dark:bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="px-2 font-mono text-slate-600 dark:text-slate-400 font-medium">
                                  {adminRegPage} / {regTotalPages}
                                </span>
                                <button
                                  onClick={() => setAdminRegPage(p => Math.min(regTotalPages, p + 1))}
                                  disabled={adminRegPage === regTotalPages}
                                  className="p-1 rounded bg-white dark:bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()
                  )}
                </div>
              </div>

              {/* Dynamic Recruiter Feedback Section */}
              <div className="bg-white dark:bg-transparent dark:premium-glass-card backdrop-blur-xl border border-slate-100 dark:border-white/5 rounded-[32px] p-8 shadow-sm dark:shadow-2xl mb-8">
                <h3 className="text-xl font-bold text-slate-850 dark:text-white mb-2 font-sans tracking-tight">
                  Community Feedback
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono mb-6">
                  Aggregated Thumbs Up / Down ratings collected from workspace members to verify recruiter activity in real-time.
                </p>

                {(() => {
                  const feedbackContacts = contacts.filter((c) => (c.thumbsUpCount || 0) > 0 || (c.thumbsDownCount || 0) > 0);
                  if (feedbackContacts.length === 0) {
                    return (
                      <div className="py-10 text-center text-xs text-slate-400 font-mono border border-dashed border-slate-200 dark:border-white/10 rounded-2xl bg-slate-50/20 dark:bg-white/5">
                        No community feedback has been recorded yet.
                      </div>
                    );
                  }

                  const feedbackTotalPages = Math.ceil(feedbackContacts.length / ADMIN_TABLE_ITEMS_PER_PAGE);
                  const paginatedFeedback = feedbackContacts.slice((adminFeedbackPage - 1) * ADMIN_TABLE_ITEMS_PER_PAGE, adminFeedbackPage * ADMIN_TABLE_ITEMS_PER_PAGE);

                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-white/5 py-2 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest font-mono">
                            <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Contact</th>
                            <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Company</th>
                            <th className="py-4 px-4 text-center bg-slate-50/50 dark:bg-[#0A1224]/50">Thumbs Up (Active)</th>
                            <th className="py-4 px-4 text-center bg-slate-50/50 dark:bg-[#0A1224]/50">Thumbs Down (Stale)</th>
                            <th className="py-4 px-4 bg-slate-50/50 dark:bg-[#0A1224]/50">Voted Members</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-sm">
                          {paginatedFeedback.map((c) => {
                            const voters = Object.keys(c.votedUsers || {}).join(', ');
                            return (
                              <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                                <td className="py-4 px-4 font-bold text-slate-805 dark:text-slate-100">
                                  {c.name}
                                </td>
                                <td className="py-4 px-4 text-slate-500 font-mono">
                                  {c.company}
                                </td>
                                <td className="py-4 px-4 text-center text-emerald-600 dark:text-emerald-400 font-extrabold">
                                  👍 {c.thumbsUpCount || 0}
                                </td>
                                <td className="py-4 px-4 text-center text-rose-600 dark:text-rose-400 font-extrabold">
                                  👎 {c.thumbsDownCount || 0}
                                </td>
                                <td className="py-4 px-4 text-xs font-mono text-slate-400 truncate max-w-[200px]" title={voters}>
                                  {voters || 'Anonymous'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      
                      {/* Pagination Footer */}
                      {feedbackTotalPages > 1 && (
                        <div className="border-t border-slate-100 dark:border-white/5 p-4 flex items-center justify-between text-xs mt-2 bg-slate-50/30 dark:bg-white/5 rounded-b-[24px]">
                          <div className="text-slate-500 dark:text-slate-400 tracking-wide">
                            Showing <span className="font-semibold text-slate-700 dark:text-white">{((adminFeedbackPage - 1) * ADMIN_TABLE_ITEMS_PER_PAGE) + 1}</span> to <span className="font-semibold text-slate-700 dark:text-white">{Math.min(adminFeedbackPage * ADMIN_TABLE_ITEMS_PER_PAGE, feedbackContacts.length)}</span> of <span className="font-semibold text-slate-700 dark:text-white">{feedbackContacts.length}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setAdminFeedbackPage(p => Math.max(1, p - 1))}
                              disabled={adminFeedbackPage === 1}
                              className="p-1 rounded bg-white dark:bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="px-2 font-mono text-slate-600 dark:text-slate-400 font-medium">
                              {adminFeedbackPage} / {feedbackTotalPages}
                            </span>
                            <button
                              onClick={() => setAdminFeedbackPage(p => Math.min(feedbackTotalPages, p + 1))}
                              disabled={adminFeedbackPage === feedbackTotalPages}
                              className="p-1 rounded bg-white dark:bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
              {/* Activity Logs Section */}
              <div className="bg-white dark:bg-transparent dark:premium-glass-card backdrop-blur-xl border border-slate-100 dark:border-white/5 rounded-[32px] p-8 shadow-sm dark:shadow-2xl mb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <h3 className="text-xl font-bold text-slate-850 dark:text-white font-sans tracking-tight">
                    Activity Logs
                  </h3>
                  {isAdmin && (
                    <button
                      id="clear-logs-btn"
                      onClick={() => setIsClearLogsModalOpen(true)}
                      className="px-4 py-2 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 hover:bg-red-100/80 dark:bg-red-500/10 dark:hover:bg-red-500/20 border border-red-200 dark:border-red-500/20 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm text-center sm:w-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Clear Logs</span>
                    </button>
                  )}
                </div>
                <ActivityLogsTable
                  logs={activityLogs}
                  isLoading={isDataLoading}
                  onRefresh={() => {
                    showToast('info', 'Updating operational audit trails...');
                  }}
                  isAdmin={isAdmin}
                />
              </div>

                </>
              )}

              {adminSubTab === 'users' && (
                <UserManagement token={localStorage.getItem('jwt') || ""} showToast={showToast} />
              )}

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      <Footer setView={handleViewShift} />

      {/* Scroll to Top button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.15 }}
            onClick={scrollToTop}
            className="fixed bottom-24 right-6 lg:bottom-6 lg:right-6 z-30 w-12 h-12 rounded-full bg-slate-900 border border-slate-800 text-white flex items-center justify-center shadow-xl active:scale-95 hover:bg-slate-800 transition-all cursor-pointer dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            aria-label="Scroll to top"
            title="Scroll to top"
            id="scroll-to-top-btn"
          >
            <ChevronUp className="w-5 h-5 stroke-[2.5]" />
          </motion.button>
        )}
      </AnimatePresence>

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
        onBulkToggleActive={handleBulkToggleActive}
        isAdmin={isAdmin}
      />

      {/* Input Modal Form Dialog */}
      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSave={handleSaveContact}
        contact={selectedContactForEdit}
        existingCompanies={uniqueCompanies}
      />

      {/* Import Contacts Modal Dialog */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportContacts}
        isAdmin={isAdmin}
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

      {/* Clear Logs Warn Modal Dialog */}
      <ConfirmModal
        isOpen={isClearLogsModalOpen}
        onClose={() => setIsClearLogsModalOpen(false)}
        onConfirm={handleClearLogs}
        title="Clear Activity Logs?"
        subtext="This will permanently remove all activity logs from the database. This action cannot be undone."
        confirmText="Clear Logs"
        cancelText="Cancel"
      />

    </div>
  );
}
