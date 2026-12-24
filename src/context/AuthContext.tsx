import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User as FirebaseUser, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { User } from '../types.ts';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  dbUser: User | null;
  activeRole: 'admin' | 'staff' | 'chef' | 'customer';
  setActiveRole: (role: 'admin' | 'staff' | 'chef' | 'customer') => void;
  loading: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  getAuthHeader: () => Promise<Record<string, string>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [activeRole, setActiveRole] = useState<'admin' | 'staff' | 'chef' | 'customer'>('staff');
  const [loading, setLoading] = useState(true);

  // Helper to construct authorization headers dynamically
  const getAuthHeader = async (): Promise<Record<string, string>> => {
    if (!firebaseUser) return {};
    try {
      const token = await firebaseUser.getIdToken();
      return {
        'Authorization': `Bearer ${token}`,
        'X-Requested-Role': activeRole,
      };
    } catch (error) {
      console.error('Error getting auth token:', error);
      return {};
    }
  };

  // Sync with Express backend when auth state changes
  const syncWithBackend = async (fUser: FirebaseUser, currentRole: string) => {
    try {
      const token = await fUser.getIdToken();
      const res = await fetch('/api/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Requested-Role': currentRole,
        }
      });
      if (res.ok) {
        const data = await res.json();
        setDbUser(data.user);
        // Initialize the role selector with their saved DB role
        if (data.user?.role) {
          setActiveRole(data.user.role);
        }
      }
    } catch (error) {
      console.error('Failed to sync user with database:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncWithBackend(user, activeRole);
      } else {
        setDbUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Sync backend when active role changes
  useEffect(() => {
    if (firebaseUser) {
      syncWithBackend(firebaseUser, activeRole);
    }
  }, [activeRole]);

  const signIn = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      console.error('Sign-in error:', error);
    } finally {
      setLoading(false);
    }
  };

  const logOut = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      setFirebaseUser(null);
      setDbUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{
      firebaseUser,
      dbUser,
      activeRole,
      setActiveRole,
      loading,
      signIn,
      logOut,
      getAuthHeader
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
