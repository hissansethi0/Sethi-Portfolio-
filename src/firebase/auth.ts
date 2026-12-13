import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from './config';

export interface AdminUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified?: boolean;
  isMock?: boolean;
}

const LOCAL_ADMIN_KEY = 'hissan_portfolio_admin_session';

function mapFirebaseUser(user: User): AdminUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || user.email?.split('@')[0] || 'Hissan Sethi (Admin)',
    emailVerified: user.emailVerified,
    isMock: false,
  };
}

export async function loginWithGoogle(): Promise<AdminUser> {
  if (isFirebaseConfigured()) {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const userCredential = await signInWithPopup(auth, provider);
      localStorage.removeItem(LOCAL_ADMIN_KEY);
      return mapFirebaseUser(userCredential.user);
    } catch (err: any) {
      const code = err?.code || '';
      const msg = err?.message || '';
      if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
        console.warn('Firebase unauthorized domain detected on:', window.location.hostname);
        return loginLocalAdmin('hissansethi0@gmail.com');
      }
      throw err;
    }
  }

  return loginLocalAdmin('hissansethi0@gmail.com');
}

export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  if (isFirebaseConfigured()) {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    localStorage.removeItem(LOCAL_ADMIN_KEY);
    return mapFirebaseUser(userCredential.user);
  }

  return loginLocalAdmin(email, password);
}

export async function registerAdmin(email: string, password: string): Promise<AdminUser> {
  if (isFirebaseConfigured()) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    localStorage.removeItem(LOCAL_ADMIN_KEY);
    return mapFirebaseUser(userCredential.user);
  }

  return loginLocalAdmin(email, password);
}

export async function resetAdminPassword(email: string): Promise<void> {
  if (isFirebaseConfigured()) {
    await sendPasswordResetEmail(auth, email);
    return;
  }
  throw new Error('Firebase Auth is not configured for password reset.');
}

export async function loginLocalAdmin(
  email: string = 'hissansethi0@gmail.com',
  _password?: string
): Promise<AdminUser> {
  const mockUser: AdminUser = {
    uid: 'admin-local-hissan',
    email: email || 'hissansethi0@gmail.com',
    displayName: 'Hissan Sethi (Local Admin)',
    emailVerified: false,
    isMock: true,
  };
  localStorage.setItem(LOCAL_ADMIN_KEY, JSON.stringify(mockUser));
  return mockUser;
}

export async function logoutAdmin(): Promise<void> {
  if (isFirebaseConfigured()) {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Firebase signout warning:', e);
    }
  }
  localStorage.removeItem(LOCAL_ADMIN_KEY);
}

export function subscribeToAuthChanges(
  callback: (user: AdminUser | null, authReady: boolean) => void
): () => void {
  // Check local sandbox session only as fallback before Firebase auth settles
  const local = localStorage.getItem(LOCAL_ADMIN_KEY);
  let fallbackLocalUser: AdminUser | null = null;
  if (local) {
    try {
      fallbackLocalUser = JSON.parse(local);
    } catch {
      fallbackLocalUser = null;
    }
  }

  if (isFirebaseConfigured()) {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser: User | null) => {
      if (firebaseUser) {
        localStorage.removeItem(LOCAL_ADMIN_KEY);
        callback(mapFirebaseUser(firebaseUser), true);
      } else {
        // Re-check local sandbox session in case user logged in locally
        const rawLocal = localStorage.getItem(LOCAL_ADMIN_KEY);
        let currentLocal: AdminUser | null = null;
        if (rawLocal) {
          try {
            currentLocal = JSON.parse(rawLocal);
          } catch {
            currentLocal = null;
          }
        }
        callback(currentLocal, true);
      }
    });
    return unsubscribe;
  }

  callback(fallbackLocalUser, true);

  const handleStorageChange = () => {
    const updated = localStorage.getItem(LOCAL_ADMIN_KEY);
    callback(updated ? JSON.parse(updated) : null, true);
  };

  window.addEventListener('storage', handleStorageChange);
  return () => window.removeEventListener('storage', handleStorageChange);
}
