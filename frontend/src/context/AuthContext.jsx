import { createContext, useContext } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const clientId =
    typeof window !== 'undefined'
      ? localStorage.getItem('lostlink_client_id') || 'public-guest'
      : 'public-guest';

  return (
    <AuthContext.Provider
      value={{
        user: { uid: clientId, displayName: 'Guest Visitor', role: 'platform_admin' },
        loading: false,
        isAuthenticated: true,
        isAdmin: true,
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
