import { createClient } from "@supabase/supabase-js";

// Retrieve Supabase credentials safely from client environment variables
const supabaseUrl = ((import.meta as any).env?.VITE_SUPABASE_URL as string) || "";
const supabaseAnonKey = ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string) || "";

// Initialize Supabase Client. If credentials are missing, we log a fallback warning.
export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// User interface mimicking Firebase structures for perfect code compatibility
export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified?: boolean;
}

// Emulate Firebase Google Auth Provider
export const googleProvider = {
  providerId: "google.com",
};

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

// Robust error logger mimicking handleFirestoreError
export function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  console.error(`Database Operation ${operationType} on ${path || "unknown"} failed:`, error);
  throw new Error(error instanceof Error ? error.message : String(error));
}

// Compat Auth state mock & handler
class SupabaseAuthCompat {
  private listeners: ((user: User | null) => void)[] = [];
  private currentUserObj: User | null = null;

  constructor() {
    this.initSession();
  }

  private async initSession() {
    // 1. Try real Supabase source
    if (supabase) {
      try {
        // Subscribe to Supabase auth events unconditionally
        supabase.auth.onAuthStateChange((event, nextSession) => {
          if (nextSession?.user) {
            this.currentUserObj = {
              uid: nextSession.user.id,
              email: nextSession.user.email || "",
              displayName: nextSession.user.user_metadata?.full_name || "Authorized Member",
              photoURL: nextSession.user.user_metadata?.avatar_url || null,
              emailVerified: true
            };
            
            // If running inside a popup, notify the opener (parent) and close
            try {
              if (window.opener) {
                window.opener.postMessage({
                  type: 'OAUTH_AUTH_SUCCESS',
                  user: this.currentUserObj
                }, '*');
                window.close();
              }
            } catch (postErr) {
              console.warn("Could not notify parent window on auth state change:", postErr);
            }
          } else {
            this.currentUserObj = null;
          }
          this.notify();
        });

        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          this.currentUserObj = {
            uid: session.user.id,
            email: session.user.email || "",
            displayName: session.user.user_metadata?.full_name || "Authorized Member",
            photoURL: session.user.user_metadata?.avatar_url || null,
            emailVerified: true
          };
          this.notify();
          
          // If running inside a popup (e.g. redirected and reloaded), notify and close
          try {
            if (window.opener) {
              window.opener.postMessage({
                type: 'OAUTH_AUTH_SUCCESS',
                user: this.currentUserObj
              }, '*');
              window.close();
            }
          } catch (postErr) {
            console.warn("Could not notify parent window on init session:", postErr);
          }
          return;
        }
      } catch (err) {
        console.warn("Could not load real Supabase session, checking local storage:", err);
      }
    }

    // 2. Fall back to local storage mock session for seamless live preview usage
    const stored = localStorage.getItem("referer_user_session");
    if (stored) {
      try {
        this.currentUserObj = JSON.parse(stored);
      } catch (e) {
        this.currentUserObj = null;
      }
    }
    this.notify();
  }

  get currentUser(): User | null {
    return this.currentUserObj;
  }

  setCurrentUser(user: User | null) {
    this.currentUserObj = user;
    if (user) {
      localStorage.setItem("referer_user_session", JSON.stringify(user));
    } else {
      localStorage.removeItem("referer_user_session");
    }
    this.notify();
  }

  subscribe(callback: (user: User | null) => void) {
    this.listeners.push(callback);
    // Emit current state immediately
    callback(this.currentUserObj);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notify() {
    this.listeners.forEach(l => l(this.currentUserObj));
  }
}

export const auth = new SupabaseAuthCompat();

// Compatibility functions mimicking old imports in components
export async function signInWithPopup(compatAuthObj: any, provider: any): Promise<any> {
  const origin = window.location.origin;

  // 1. If physical Supabase is configured, use real Supabase Google Sign-In with OAuth redirect inside popup
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: origin,
          skipBrowserRedirect: true
        }
      });
      if (error) throw error;
      if (!data?.url) {
        throw new Error("No authorization URL returned from Supabase.");
      }

      // Return a promise that resolves when the popup sends back OAUTH_AUTH_SUCCESS
      return new Promise((resolve, reject) => {
        const authWindow = window.open(
          data.url,
          "google_oauth_popup",
          "width=600,height=700"
        );

        if (!authWindow) {
          reject(new Error("POPUP_BLOCKED"));
          return;
        }

        const handleMessage = (event: MessageEvent) => {
          const messageOrigin = event.origin;
          if (
            !messageOrigin.endsWith('.run.app') && 
            !messageOrigin.includes('localhost') && 
            !messageOrigin.includes('referlyhub.vercel.app') && 
            !messageOrigin.includes('vercel.app')
          ) {
            return;
          }

          if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
            const userObj = event.data.user;
            if (userObj) {
              auth.setCurrentUser(userObj);
              window.removeEventListener('message', handleMessage);
              clearInterval(checkClosedInterval);
              resolve({ user: userObj });
            }
          }
        };

        window.addEventListener('message', handleMessage);

        const checkClosedInterval = setInterval(() => {
          if (authWindow.closed) {
            clearInterval(checkClosedInterval);
            window.removeEventListener('message', handleMessage);
            resolve({ user: auth.currentUser });
          }
        }, 1050);
      });
    } catch (e) {
      console.warn("Supabase OAuth initial flow failed, falling back to custom OAuth:", e);
    }
  }

  // 2. Fall back to custom OAuth / API server flow
  try {
    const res = await fetch(`/api/auth/google/url?origin=${encodeURIComponent(origin)}`);
    if (!res.ok) {
      throw new Error("Failed to contact authorized authentication server");
    }
    const data = await res.json();
    if (data.error === "credentials_missing") {
      throw new Error("GOOGLE_CREDENTIALS_MISSING");
    }
    if (!data.url) {
      throw new Error("No authorization URL returned from the server.");
    }

    // Return a promise that resolves when the popup sends the message
    return new Promise((resolve, reject) => {
      const authWindow = window.open(
        data.url,
        "google_oauth_popup",
        "width=600,height=700"
      );

      if (!authWindow) {
        reject(new Error("POPUP_BLOCKED"));
        return;
      }

      // Handler for popup messages
      const handleMessage = (event: MessageEvent) => {
        // Validate origin
        const messageOrigin = event.origin;
        if (
          !messageOrigin.endsWith('.run.app') && 
          !messageOrigin.includes('localhost') && 
          !messageOrigin.includes('referlyhub.vercel.app') && 
          !messageOrigin.includes('vercel.app')
        ) {
          return;
        }

        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          const userObj = event.data.user;
          if (userObj) {
            auth.setCurrentUser(userObj);
            window.removeEventListener('message', handleMessage);
            clearInterval(checkClosedInterval);
            resolve({ user: userObj });
          }
        }
      };

      window.addEventListener('message', handleMessage);

      // Timeout / check if window closed so we can reject
      const checkClosedInterval = setInterval(() => {
        if (authWindow.closed) {
          clearInterval(checkClosedInterval);
          window.removeEventListener('message', handleMessage);
          reject(new Error("Authentication window was closed before completion."));
        }
      }, 1000);
    });
  } catch (err: any) {
    if (err.message === "GOOGLE_CREDENTIALS_MISSING") {
      throw new Error("GOOGLE_CREDENTIALS_MISSING");
    }
    if (err.message === "POPUP_BLOCKED") {
      throw new Error("Popup blocked! Please allow popups for this site so Google Sign-In can open.");
    }
    throw err;
  }
}

export async function signOut(compatAuthObj: any): Promise<void> {
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Real Supabase signOut failed, doing fallback out:", e);
    }
  }
  auth.setCurrentUser(null);
}

export function onAuthStateChanged(compatAuthObj: SupabaseAuthCompat, callback: (user: User | null) => void) {
  return compatAuthObj.subscribe(callback);
}
