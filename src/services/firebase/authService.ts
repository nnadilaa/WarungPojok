import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import { User } from '../../types';

/**
 * Mengonversi kode galat Firebase Auth menjadi pesan ramah pengguna dalam Bahasa Indonesia
 * tanpa membocorkan internal tokens, private keys, atau stack traces.
 */
export function getFriendlyAuthErrorMessage(error: unknown): string {
  const errorStr = error instanceof Error ? error.message : String(error);
  if (errorStr.includes('auth/email-already-in-use')) {
    return 'Alamat email ini sudah terdaftar. Silakan langsung masuk atau gunakan email lain.';
  }
  if (errorStr.includes('auth/invalid-email')) {
    return 'Format alamat email tidak valid (contoh: nama@email.com).';
  }
  if (errorStr.includes('auth/weak-password')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
  }
  if (
    errorStr.includes('auth/user-not-found') ||
    errorStr.includes('auth/wrong-password') ||
    errorStr.includes('auth/invalid-credential')
  ) {
    return 'Email atau kata sandi tidak cocok. Silakan periksa kembali.';
  }
  if (errorStr.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan masuk yang gagal. Akses sementara dibatasi demi keamanan, silakan coba beberapa saat lagi.';
  }
  if (errorStr.includes('auth/user-disabled')) {
    return 'Akun ini telah dinonaktifkan oleh administrator toko.';
  }
  if (errorStr.includes('auth/network-request-failed')) {
    return 'Gagal terhubung ke jaringan. Periksa koneksi internet Anda.';
  }
  if (errorStr.includes('incomplete-profile')) {
    return 'Profil akun belum lengkap di database. Silakan hubungi admin atau daftar ulang.';
  }
  return 'Terjadi kendala pada layanan autentikasi. Silakan periksa kembali kredensial Anda.';
}

export const firebaseAuthService = {
  /**
   * Mengambil data profil pengguna dari koleksi /users/{uid}
   */
  async getUserProfile(uid: string): Promise<User | null> {
    try {
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (!userSnap.exists()) return null;
      return userSnap.data() as User;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }
  },

  /**
   * Pembuatan/pemulihan profil pelanggan secara idempoten dan aman.
   * - Memastikan UID selalu cocok dengan auth.currentUser.uid.
   * - Tidak pernah menimpa profil yang sudah ada (menjaga role admin tetap aman).
   * - Hanya memberikan role 'customer' pada pembuatan publik (sesuai Security Rules).
   */
  async createCustomerProfileIfMissing(
    fbUser: FirebaseUser,
    fallbackName?: string,
    phone?: string
  ): Promise<User | null> {
    if (!fbUser || !fbUser.uid) return null;

    // 1. Cek apakah dokumen profil sudah ada di Firestore
    const existing = await this.getUserProfile(fbUser.uid);
    if (existing) {
      // Profil sudah ada: kembalikan langsung tanpa menimpa data/role
      return existing;
    }

    // 2. Jika belum ada, buat profil pelanggan baru yang valid
    const cleanEmail = (fbUser.email || '').trim().toLowerCase();
    const cleanName = (fallbackName || fbUser.displayName || cleanEmail.split('@')[0] || 'Pelanggan').trim();
    const now = new Date().toISOString();

    const newProfile: User = {
      uid: fbUser.uid,
      name: cleanName,
      email: cleanEmail,
      phone: (phone || '').trim(),
      role: 'customer', // Keamanan: Selalu 'customer', dilarang eskalasi
      createdAt: now,
    };

    try {
      await setDoc(doc(db, 'users', fbUser.uid), {
        ...newProfile,
        updatedAt: now,
      });
      return newProfile;
    } catch (err) {
      console.error('Gagal membuat profil Firestore saat pemulihan:', err);
      return null;
    }
  },

  /**
   * Masuk menggunakan Email dan Password dengan deteksi dan pemulihan profil tidak lengkap
   */
  async login(email: string, password: string): Promise<User> {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    let userProfile = await this.getUserProfile(cred.user.uid);

    // Deteksi profil tidak lengkap (Auth ada tapi Firestore belum dibuat)
    if (!userProfile) {
      console.warn('Terdeteksi akun Auth tanpa dokumen profil Firestore. Mencoba pemulihan profil...');
      userProfile = await this.createCustomerProfileIfMissing(
        cred.user,
        cred.user.displayName || email.split('@')[0]
      );

      // Jika pemulihan tetap gagal, jangan biarkan user masuk dalam state tidak konsisten
      if (!userProfile) {
        await signOut(auth);
        throw new Error('incomplete-profile: Gagal memuat atau memulihkan profil akun.');
      }
    }

    return userProfile;
  },

  /**
   * Pendaftaran akun baru publik (Auth + Profil Firestore)
   * Jika pembuatan profil Firestore gagal, lakukan sign-out agar tidak meninggalkan state login gantung
   */
  async register(name: string, email: string, phone: string, password: string): Promise<User> {
    const cleanEmail = email.trim().toLowerCase();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const uid = cred.user.uid;

    const newUser: User = {
      uid,
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      role: 'customer', // Keamanan: Pendaftaran publik selalu customer
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'users', uid), {
        ...newUser,
        updatedAt: new Date().toISOString(),
      });
    } catch (dbErr) {
      // Jika penulisan Firestore gagal, keluarkan user dari sesi Auth agar tidak ada session gantung
      await signOut(auth);
      handleFirestoreError(dbErr, OperationType.CREATE, `users/${uid}`);
    }

    return newUser;
  },

  /**
   * Keluar dari sesi Firebase Auth
   */
  async logout(): Promise<void> {
    await signOut(auth);
  },

  /**
   * Memperbarui data nama dan nomor telepon pengguna (Role dilindungi oleh Rules)
   */
  async updateProfile(uid: string, data: Partial<Pick<User, 'name' | 'phone'>>): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...data,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  /**
   * Berlangganan perubahan status autentikasi Firebase
   */
  onAuthStateChange(callback: (user: FirebaseUser | null) => void): () => void {
    return onAuthStateChanged(auth, callback);
  },
};
