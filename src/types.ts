export interface Contact {
  id: string;
  company: string;
  name: string;
  fullName: string;
  email: string;
  phone?: string;
  linkedin?: string;
  active: boolean;
  ownerId: string;
  createdBy: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
  thumbsUpCount?: number;
  thumbsDownCount?: number;
  votedUsers?: { [email: string]: 'up' | 'down' };
  linkedinVerified?: boolean;
}

export interface ActivityLog {
  id: string;
  contactId?: string;
  contactName: string;
  company: string;
  action: 'created' | 'updated' | 'deleted' | 'bulk_deleted' | 'thumbs_up' | 'thumbs_down';
  userId: string;
  userName: string;
  timestamp: any; // Firestore Timestamp
}

export type AppView = 'dashboard' | 'contacts' | 'export' | 'admin' | 'admin-activity' | 'profile' | 'terms' | 'privacy' | 'community-guidelines';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
  duration?: number;
}
