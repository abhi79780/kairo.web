import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  register: (email: string, password: string) => Promise<User>;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const register = async (email: string, password: string) => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    const cred = await createUserWithEmailAndPassword(
      firebaseAuth,
      email.trim(),
      password
    );
    return cred.user;
  };

  const login = async (email: string, password: string) => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    const cred = await signInWithEmailAndPassword(
      firebaseAuth,
      email.trim(),
      password
    );
    return cred.user;
  };

  const logout = async () => {
    if (!firebaseAuth) return;
    await signOut(firebaseAuth);
  };

  const resetPassword = async (email: string) => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    await sendPasswordResetEmail(firebaseAuth, email.trim());
  };

  const getIdToken = async (forceRefresh = false) => {
    if (!firebaseAuth?.currentUser) return null;
    return firebaseAuth.currentUser.getIdToken(forceRefresh);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: isFirebaseConfigured,
        register,
        login,
        logout,
        resetPassword,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
