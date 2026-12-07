import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from '../lib/firebase';
import {
  fetchUserEntitlement,
  type EntitlementData,
} from '../lib/entitlement';

export interface EntitlementCheckResult {
  data: EntitlementData | null;
  error: string | null;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  entitlement: EntitlementData | null;
  entitlementLoading: boolean;
  entitlementError: string | null;
  refreshEntitlement: (force?: boolean) => Promise<EntitlementCheckResult>;
  setEntitlementData: (next: EntitlementData | null) => void;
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
  const [entitlement, setEntitlement] = useState<EntitlementData | null>(null);
  const [entitlementLoading, setEntitlementLoading] = useState<boolean>(false);
  const [entitlementError, setEntitlementError] = useState<string | null>(null);

  const epochRef = useRef<number>(0);
  const inFlightRef = useRef<{
    uid: string;
    promise: Promise<EntitlementCheckResult>;
  } | null>(null);

  const refreshEntitlement = useCallback(
    async (force = false): Promise<EntitlementCheckResult> => {
      const currentUser = firebaseAuth?.currentUser || user;
      if (!currentUser) {
        setEntitlement(null);
        setEntitlementError(null);
        setEntitlementLoading(false);
        return { data: null, error: null };
      }

      if (!force && inFlightRef.current?.uid === currentUser.uid) {
        return inFlightRef.current.promise;
      }

      const epoch = epochRef.current;
      const uid = currentUser.uid;
      setEntitlementLoading(true);
      setEntitlementError(null);

      const promise = (async (): Promise<EntitlementCheckResult> => {
        try {
          const token = await currentUser.getIdToken();
          const data = await fetchUserEntitlement(token);
          if (epochRef.current === epoch) {
            setEntitlement(data);
            setEntitlementError(null);
          }
          return { data, error: null };
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Unable to verify account entitlement.';
          if (epochRef.current === epoch) {
            setEntitlement(null);
            setEntitlementError(msg);
          }
          return { data: null, error: msg };
        } finally {
          if (inFlightRef.current?.uid === uid && epochRef.current === epoch) {
            inFlightRef.current = null;
          }
          if (epochRef.current === epoch) {
            setEntitlementLoading(false);
          }
        }
      })();

      inFlightRef.current = { uid, promise };
      return promise;
    },
    [user]
  );

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(firebaseAuth, (nextUser) => {
      epochRef.current += 1;
      inFlightRef.current = null;
      setUser(nextUser);
      setEntitlement(null);
      setEntitlementError(null);
      setLoading(false);
      if (nextUser) {
        const epoch = epochRef.current;
        const uid = nextUser.uid;
        setEntitlementLoading(true);
        const promise = (async (): Promise<EntitlementCheckResult> => {
          try {
            const token = await nextUser.getIdToken();
            const data = await fetchUserEntitlement(token);
            if (epochRef.current === epoch) {
              setEntitlement(data);
              setEntitlementError(null);
            }
            return { data, error: null };
          } catch (err) {
            const msg =
              err instanceof Error
                ? err.message
                : 'Unable to verify account entitlement.';
            if (epochRef.current === epoch) {
              setEntitlement(null);
              setEntitlementError(msg);
            }
            return { data: null, error: msg };
          } finally {
            if (inFlightRef.current?.uid === uid && epochRef.current === epoch) {
              inFlightRef.current = null;
            }
            if (epochRef.current === epoch) {
              setEntitlementLoading(false);
            }
          }
        })();
        inFlightRef.current = { uid, promise };
      } else {
        setEntitlementLoading(false);
      }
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
        entitlement,
        entitlementLoading,
        entitlementError,
        refreshEntitlement,
        setEntitlementData: setEntitlement,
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
