export interface User {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL?: string | null;
  rawPassword?: string | null;
}

export const auth = {
  currentUser: null as User | null,
};

let callback: ((user: User | null) => void) | null = null;
let currentMockUser: User | null = null;

export const onAuthStateChanged = (authInstance: any, cb: (user: User | null) => void) => {
  callback = cb;
  // Initially resolve session from JWT if exists in localStorage
  const checkToken = async () => {
    const token = localStorage.getItem('jwt');
    if (token) {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const { user } = await res.json();
          currentMockUser = { 
            uid: user.id, 
            email: user.email, 
            displayName: user.name, 
            photoURL: user.profileImage,
            rawPassword: user.rawPassword 
          };
        } else {
          localStorage.removeItem('jwt');
        }
      } catch (e) { }
    }
    cb(currentMockUser);
  };
  checkToken();

  return () => {
    callback = null;
  };
};

export const triggerAuthChange = (user: User | null) => {
  currentMockUser = user;
  if (callback) callback(user);
};

export const signOut = async (authInstance: any) => {
  localStorage.removeItem('jwt');
  triggerAuthChange(null);
};

export const signInWithPopup = async () => {
  // Removing google popup functionality, this should not be called directly.
  throw new Error("Google Sign-In is disabled. Use Manual Auth.");
};
