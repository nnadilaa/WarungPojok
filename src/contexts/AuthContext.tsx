import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, UserRole } from '../types';
import { INITIAL_USERS } from '../data/seedData';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; message: string }>;
  register: (name: string, email: string, phone: string, password?: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  quickSwitchUser: (role: UserRole) => void;
  updateUserProfile: (data: Partial<Pick<User, 'name' | 'phone'>>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'wp_auth_user_v1';
const USERS_STORAGE_KEY = 'wp_all_users_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allUsers, setAllUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_USERS;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    // Default to customer user Nadila Safitri for showcase
    return INITIAL_USERS[0];
  });

  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(allUsers));
    } catch {
      // ignore
    }
  }, [allUsers]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [currentUser]);

  const login = async (email: string, _password?: string): Promise<{ success: boolean; message: string }> => {
    const user = allUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return { success: false, message: 'Email tidak ditemukan. Silakan mendaftar terlebih dahulu.' };
    }
    setCurrentUser(user);
    return { success: true, message: `Selamat datang kembali, ${user.name}!` };
  };

  const register = async (name: string, email: string, phone: string, _password?: string): Promise<{ success: boolean; message: string }> => {
    const existing = allUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      return { success: false, message: 'Email sudah terdaftar. Silakan langsung masuk.' };
    }

    // Security invariant: public registration ALWAYS assigns 'customer' role.
    const newUser: User = {
      uid: `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role: 'customer',
      createdAt: new Date().toISOString(),
    };

    setAllUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    return { success: true, message: 'Pendaftaran berhasil! Akun Anda siap digunakan.' };
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const quickSwitchUser = (role: UserRole) => {
    const target = allUsers.find((u) => u.role === role) || INITIAL_USERS.find((u) => u.role === role);
    if (target) {
      setCurrentUser(target);
    }
  };

  const updateUserProfile = (data: Partial<Pick<User, 'name' | 'phone'>>) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, ...data };
    setCurrentUser(updatedUser);
    setAllUsers((prev) => prev.map((u) => (u.uid === updatedUser.uid ? updatedUser : u)));
  };

  const isAuthenticated = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isAdmin,
        login,
        register,
        logout,
        quickSwitchUser,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
