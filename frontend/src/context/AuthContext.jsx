import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import {
  demoLogin as apiDemoLogin,
  fetchCurrentUser,
  getStoredToken,
  loginUser as apiLoginUser,
  registerUser as apiRegisterUser,
  setStoredToken,
  syncFirebaseUser,
} from '../services/api';
import {
  firebaseAuth,
  firebaseGoogleSignIn,
  firebaseSignIn,
  firebaseSignOut,
  firebaseSignUp,
  isFirebaseConfigured,
} from '../services/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDemoSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await fetchCurrentUser();
      setUser(profile);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      loadDemoSession();
      return;
    }

    const unsubscribe = onIdTokenChanged(firebaseAuth, async (fbUser) => {
      if (!fbUser) {
        setStoredToken(null);
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const token = await fbUser.getIdToken();
        setStoredToken(token);
        const profile = await syncFirebaseUser(
          { displayName: fbUser.displayName || undefined },
          token
        );
        setUser(profile);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [loadDemoSession]);

  const demoLogin = async (payload) => {
    const result = await apiDemoLogin(payload);
    setStoredToken(result.token);
    setUser(result.user);
    return result.user;
  };

  const login = async (payload) => {
    if (isFirebaseConfigured) {
      const fbUser = await firebaseSignIn(payload.email, payload.password);
      const token = await fbUser.getIdToken();
      setStoredToken(token);
      const profile = await syncFirebaseUser(
        { displayName: fbUser.displayName || undefined },
        token
      );
      setUser(profile);
      return profile;
    }
    const result = await apiLoginUser(payload);
    setStoredToken(result.token);
    setUser(result.user);
    return result.user;
  };

  const register = async (payload) => {
    if (isFirebaseConfigured) {
      const fbUser = await firebaseSignUp(payload.email, payload.password, payload.displayName);
      const token = await fbUser.getIdToken(true);
      setStoredToken(token);
      const profile = await syncFirebaseUser(
        {
          displayName: payload.displayName,
          role: payload.role,
          organisationId: payload.organisationId || 'campus-main',
        },
        token
      );
      setUser(profile);
      return profile;
    }
    const result = await apiRegisterUser(payload);
    setStoredToken(result.token);
    setUser(result.user);
    return result.user;
  };

  const loginWithGoogle = async () => {
    const fbUser = await firebaseGoogleSignIn();
    const token = await fbUser.getIdToken();
    setStoredToken(token);
    const profile = await syncFirebaseUser(
      { displayName: fbUser.displayName || undefined },
      token
    );
    setUser(profile);
    return profile;
  };

  const logout = async () => {
    if (isFirebaseConfigured) {
      await firebaseSignOut();
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseAuth: isFirebaseConfigured,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'org_admin' || user?.role === 'platform_admin',
        demoLogin,
        login,
        register,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
