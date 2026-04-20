import React, { useMemo, useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { AuthContext, type AuthUser, type UserRole } from './auth';
import { setAccessTokenGetter } from '@/lib/api';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { 
    isAuthenticated, 
    isLoading, 
    user: auth0User, 
    loginWithRedirect, 
    logout: auth0Logout,
    getAccessTokenSilently
  } = useAuth0();

  // Extract RBAC role from the user claims.
  // This looks for a custom namespace like "https://hourstack.com/roles" 
  // or falls back to 'manager' if the email matches hardcoded domains during testing.
  const role: UserRole | null = useMemo(() => {
    if (!auth0User) return null;
    
    // 1. Check for standard custom claims
    const rolesClaimKeys = [
      'https://hourstack.com/roles',
      'https://tymelytics.com/roles',
      'roles',
      'role'
    ];
    
    for (const key of rolesClaimKeys) {
      if (auth0User[key]) {
        const roles = Array.isArray(auth0User[key]) ? auth0User[key] : [auth0User[key]];
        // If the array contains 'manager' or 'admin', treat as manager
        if (roles.some((r: string) => r.toLowerCase() === 'manager' || r.toLowerCase() === 'admin')) {
          return 'manager';
        }
        if (roles.length > 0) return 'employee';
      }
    }

    // 2. Fallback logic during rapid prototyping (e.g. if the user email has 'manager' in it)
    if (auth0User.email?.toLowerCase().includes('manager') || auth0User.email?.toLowerCase() === 'gautham.work2004@gmail.com') {
      return 'manager';
    }
    
    // Default everyone else to employee
    return 'employee';
  }, [auth0User]);

  const user: AuthUser | null = useMemo(() => {
    if (!auth0User || !role) return null;
    return {
      name: auth0User.name || auth0User.nickname || 'Unknown User',
      email: auth0User.email || '',
      role: role,
    };
  }, [auth0User, role]);

  const login = async () => {
    try {
      console.log('Initiating Auth0 redirect...');
      await loginWithRedirect({
        appState: { returnTo: '/' }
      });
    } catch (e) {
      console.error('Failed to trigger Auth0 login redirect:', e);
      alert('Failed to trigger login. Ensure Auth0 is correctly configured.');
    }
  };

  const logout = () => {
    auth0Logout({ logoutParams: { returnTo: typeof window !== 'undefined' ? window.location.origin : '/' } });
  };

  const getAccessToken = async () => {
    try {
      return await getAccessTokenSilently();
    } catch {
      return null;
    }
  };

  useEffect(() => {
    setAccessTokenGetter(getAccessToken);
  }, [getAccessTokenSilently]);

  const value = useMemo(
    () => ({ isAuthenticated, isLoading, user, role, login, logout, getAccessToken }),
    [isAuthenticated, isLoading, user, role]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
