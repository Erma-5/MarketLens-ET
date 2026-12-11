import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';

export interface AuthUser {
  id: string;
  displayName: string;
  email: string;
  role: 'USER' | 'VENDOR' | 'B2B_BUYER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN';
  accountStatus: string;
  reputationScore?: number;
  smsAlerts?: boolean;
  emailAlerts?: boolean;
  pushAlerts?: boolean;
}

export interface UserSubscription {
  hasActiveSubscription: boolean;
  subscription: any | null;
  daysRemaining: number;
  paymentHistory: any[];
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  isVendor: boolean;
  isB2B: boolean;
  subscription: UserSubscription | null;
  hasActiveSubscription: boolean;
  refreshSubscription: () => Promise<void>;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (data: {
    displayName: string;
    email: string;
    password: string;
    confirmPassword?: string;
    role: 'USER' | 'VENDOR';
    businessName?: string;
    contactPhone?: string;
    address1?: string;
    address2?: string;
    isCustomAddress1?: boolean;
    isCustomAddress2?: boolean;
    mapLink?: string;
  }) => Promise<void>;
  googleAuth: (data: Parameters<typeof api.googleAuth>[0]) => Promise<{
    requiresProfileCompletion: boolean;
    googleProfile?: { email: string; displayName: string; googleId: string | null };
  }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);

  const fetchSubscription = async () => {
    try {
      const sub = await api.getMySubscription();
      setSubscription(sub);
    } catch {
      setSubscription(null);
    }
  };

  useEffect(() => {
    // Check existing session via /auth/me
    let mounted = true;
    api
      .getMe()
      .then((res) => {
        if (mounted && res && res.user) {
          setUser(res.user);
          // Fetch subscription for user
          api
            .getMySubscription()
            .then((sub) => {
              if (mounted) setSubscription(sub);
            })
            .catch(() => {
              if (mounted) setSubscription(null);
            });
        }
      })
      .catch(() => {
        // Unauthenticated or expired session
        if (mounted) {
          setUser(null);
          setSubscription(null);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await api.login(credentials);
    setUser(res.user);
    await fetchSubscription();
  };

  const register = async (data: Parameters<typeof api.register>[0]) => {
    const res = await api.register(data);
    setUser(res.user);
    await fetchSubscription();
  };

  const googleAuth = async (data: Parameters<typeof api.googleAuth>[0]) => {
    const res = await api.googleAuth(data);
    if (!res.requiresProfileCompletion && res.user) {
      setUser(res.user);
      await fetchSubscription();
    }
    return {
      requiresProfileCompletion: res.requiresProfileCompletion,
      googleProfile: res.googleProfile,
    };
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setSubscription(null);
      // Hard redirect to clear any in-memory application caches securely
      window.location.href = '/login';
    }
  };

  const isStaff = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'MODERATOR';
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const isVendor = user?.role === 'VENDOR';
  const isB2B = user?.role === 'B2B_BUYER';
  const hasActiveSubscription =
    isStaff || isVendor || isB2B || (subscription?.hasActiveSubscription ?? false);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isStaff,
        isAdmin,
        isVendor,
        isB2B,
        subscription,
        hasActiveSubscription,
        refreshSubscription: fetchSubscription,
        login,
        register,
        googleAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
