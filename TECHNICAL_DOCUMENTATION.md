# TECHNICAL DOCUMENTATION — WARUNG POJOK
## Sistem Informasi Persediaan dan Penjualan Berbasis Web pada UMKM Toko Sembako

**Versi Dokumen:** 1.0.0  
**Status:** Implementasi Aktif  
**Model Transaksi:** Simulasi Pembayaran Demo (Showcase PKL)

---

### 1. Arsitektur Aplikasi
Aplikasi mengusung pola arsitektur modular yang memisahkan tanggung jawab:
- `src/types/`: Definisi kontrak tipe TypeScript untuk produk, satuan, pesanan, pergerakan stok, pengeluaran, pengguna, dan pengaturan toko.
- `src/services/`: Logika domain persediaan (`inventoryService`), kalkulasi harga (`pricingService`), manajemen pesanan (`orderService`), dan laporan finansial (`reportService`).
- `src/contexts/`: Global state management untuk Theme (light/dark), Auth (customer & admin session), Cart (keranjang belanja dengan persistensi dan validasi opsi jual), dan StoreSettings (informasi toko, ongkir, dll).
- `src/components/`: Komponen UI modular (common, layout, product, cart, admin).
- `src/pages/`: Halaman Storefront (Home, Products, ProductDetail, Cart, Checkout, Payment, Orders, About, Contact) dan Admin Dashboard (Dashboard, Products, Inventory & Movements, Orders, Expenses, Price History, Reports, Settings).

### 2. Aturan Transaksi & Penahanan Stok
1. **Model Kuantitas Integer**: Menghindari floating-point error dengan mengonversi opsi jual ke `baseQty` integer (misalnya gram atau sachet).
2. **Reservasi 15 Menit**:
   - Saat checkout dibuat, order mencatat `expiresAt = Date.now() + 15 * 60 * 1000`.
   - `reservedQtyBase` dinaikkan secara atomik.
   - Status awal: `paymentStatus = 'pending'`, `orderStatus = 'awaiting_confirmation'`.
3. **Penyelesaian Pembayaran (Simulasi)**:
   - Tombol "Simulasikan Pembayaran Berhasil" hanya dapat dipanggil sebelum `expiresAt`.
   - Menurunkan `onHandQtyBase` dan melepaskan `reservedQtyBase`.
   - Status menjadi `paymentStatus = 'paid_simulated'`.
   - Menghasilkan record `stock_movements` dengan tipe `sale_commit`.
4. **Pembatalan / Expired**:
   - Jika order dibatalkan oleh pengguna atau kedaluwarsa terdeteksi saat query on-demand, `reservedQtyBase` dilepaskan.
   - Status menjadi `paymentStatus = 'cancelled'` atau `'expired'`.
   - Menghasilkan record `stock_movements` dengan tipe `release`.

### 3. Keamanan & Role Access Control
- Tidak ada opsi role admin pada formulir pendaftaran pelanggan.
- Akun admin bawaan untuk demonstrasi disediakan dengan kredensial yang jelas untuk keperluan peninjauan PKL.
- Route admin dilindungi oleh `AdminGuard` yang memvalidasi role akun aktif.
- Data kontak dan alamat hanya digunakan untuk simulasi pengantaran pesanan.
