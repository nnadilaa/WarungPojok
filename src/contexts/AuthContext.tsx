import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, UserRole } from '../types';
import { firebaseAuthService, getFriendlyAuthErrorMessage } from '../services/firebase';
import { User as FirebaseUser } from 'firebase/auth';

interface AuthContextType {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; message: string }>;
  register: (name: string, email: string, phone: string, password?: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  quickSwitchUser: (role: UserRole) => void;
  updateUserProfile: (data: Partial<Pick<User, 'name' | 'phone'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Kunci mock lama untuk pembersihan transisi terkontrol
const OLD_AUTH_STORAGE_KEY = 'wp_auth_user_v1';
const OLD_USERS_STORAGE_KEY = 'wp_all_users_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Transisi Terkontrol: Hapus kunci mock auth lama tanpa menghapus data localStorage lain (seperti keranjang)
  useEffect(() => {
    try {
      localStorage.removeItem(OLD_AUTH_STORAGE_KEY);
      localStorage.removeItem(OLD_USERS_STORAGE_KEY);
    } catch {
      // Abaikan jika localStorage tidak dapat diakses
    }
  }, []);

  // Sinkronisasi status autentikasi melalui Firebase Auth Observer
  useEffect(() => {
    const unsubscribe = firebaseAuthService.onAuthStateChange(async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          let profile = await firebaseAuthService.getUserProfile(fbUser.uid);
          if (!profile) {
            // Fase 3.2.1: Profil Firestore tidak ada (incomplete state).
            // Lakukan pemulihan idempoten dan aman dengan membuat dokumen profil customer.
            console.warn(`[AuthContext] Firestore profile missing for UID ${fbUser.uid}. Attempting safe recovery...`);
            profile = await firebaseAuthService.createCustomerProfileIfMissing(fbUser);
          }

          if (profile) {
            setCurrentUser(profile);
          } else {
            // Jika profil tetap gagal dibuat/ditemukan, jangan berikan akses apa pun.
            console.error(`[AuthContext] Incomplete profile for UID ${fbUser.uid}. Access denied.`);
            setCurrentUser(null);
          }
        } catch (err) {
          console.error('[AuthContext] Error verifying Firestore user profile:', err);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password?: string): Promise<{ success: boolean; message: string }> => {
    if (!password) {
      return { success: false, message: 'Kata sandi akun wajib diisi.' };
    }
    try {
      const user = await firebaseAuthService.login(email, password);
      setCurrentUser(user);
      return { success: true, message: `Selamat datang kembali, ${user.name}!` };
    } catch (err) {
      return { success: false, message: getFriendlyAuthErrorMessage(err) };
    }
  };

  const register = async (
    name: string,
    email: string,
    phone: string,
    password?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!password) {
      return { success: false, message: 'Kata sandi akun wajib diisi.' };
    }
    try {
      // Keamanan: Pendaftaran publik secara kaku mengunci role = 'customer'
      const user = await firebaseAuthService.register(name, email, phone, password);
      setCurrentUser(user);
      return { success: true, message: 'Pendaftaran berhasil! Akun Anda siap digunakan.' };
    } catch (err) {
      return { success: false, message: getFriendlyAuthErrorMessage(err) };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await firebaseAuthService.logout();
      setCurrentUser(null);
      setFirebaseUser(null);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const updateUserProfile = async (data: Partial<Pick<User, 'name' | 'phone'>>): Promise<void> => {
    if (!currentUser) return;
    await firebaseAuthService.updateProfile(currentUser.uid, data);
    setCurrentUser((prev) => (prev ? { ...prev, ...data } : null));
  };

  // Fase 3.2.1: Password hardcoded telah dihilangkan dari source code frontend.
  // Penggantian peran terarah mengarahkan pengguna untuk login terotentikasi.
  const quickSwitchUser = async (_role: UserRole) => {
    await logout();
  };

  const isAuthenticated = !!currentUser && !!firebaseUser;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        firebaseUser,
        isAuthenticated,
        isAdmin,
        loading,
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
