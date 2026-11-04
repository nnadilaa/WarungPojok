# Warung Pojok — Sistem Informasi Persediaan dan Penjualan Sembako

Aplikasi web e-commerce dan sistem informasi persediaan sembako yang dirancang untuk UMKM toko sembako harian. Proyek ini dibangun untuk laporan PKL:
> **“Perancangan dan Implementasi Sistem Informasi Persediaan dan Penjualan Berbasis Web pada UMKM Toko Sembako”**

---

## 🌟 Fitur Utama

### 🛒 Storefront Pembeli (Sesuai Desain Referensi)
- **Beranda Langsung Terbuka**: Akses langsung tanpa login.
- **Kartu "Info Harga Hari Ini"**: Menampilkan dinamika harga pasar yang diinput admin (naik/turun per komoditas).
- **Multi-Opsi Jual & Paket Hemat**: Dukungan produk eceran, paket hemat (misal: 1 sachet Rp2.000, paket 3 sachet Rp5.000, 1 renceng 10 sachet Rp15.000), serta produk timbangan (250g, 500g, 1kg).
- **Keranjang Belanja Interaktif**: Perhitungan subtotal per varian, opsi catatan per item, kupon diskon (`HEMATWARUNG`), dan bar progres gratis ongkir tetangga.
- **Checkout & Pemenuhan**: Pilihan Diantar ke Rumah (Delivery) atau Ambil Sendiri di Toko (Pickup).
- **Simulasi Pembayaran Demo**: Pembayaran tanpa uang sungguhan dengan batasan waktu reservasi stok 15 menit.
- **Riwayat Pesanan Pelanggan**: Lacak status pesanan secara berkala.
- **Tema Dual-Mode**: Dukungan Light Mode (warm white / cream) & Dark Mode (charcoal warm-emerald).

### ⚙️ Dashboard Admin Toko
- **Ringkasan Real-Time**: Omzet riil (hanya dari pesanan lunas simulasi), pesanan aktif, pengeluaran, peringatan stok menipis, dan estimasi laba.
- **Manajemen Produk & Kategori**: Tambah/edit produk lengkap dengan harga modal, harga jual, dan opsi paket.
- **Pengelolaan Persediaan & Mutasi**: Catat barang masuk, barang keluar manual, penyesuaian stok, serta riwayat mutasi audit trail.
- **Pengelolaan Pesanan**: Perbarui status pesanan dari menunggu konfirmasi hingga selesai.
- **Pencatatan Pengeluaran**: Kelola biaya operasional harian (listrik, kantong plastik, transportasi, dll).
- **Laporan Finansial & HPP**: Laporan komprehensif Omzet, HPP berdasarkan modal saat pesanan dibuat, Laba Kotor, Pengeluaran, dan Estimasi Laba Bersih.
- **Riwayat Perubahan Harga**: Kelola catatan harga komoditas pasar untuk ditampilkan di beranda.
- **Pengaturan Toko**: Konfigurasi nama toko, alamat, nomor WhatsApp, jam operasional, dan aturan ongkos kirim.

---

## 🔑 Akun Demo untuk Pengujian & Showcase PKL

Aplikasi telah dilengkapi mode demonstrasi dengan data bawaan:
- **Akun Pelanggan (Customer)**:
  - Email: `budi@warungpojok.test`
  - Password: `password123`
- **Akun Administrator**:
  - Email: `admin@warungpojok.test`
  - Password: `adminpassword123`
- *Catatan*: Terdapat tombol cepat **"Login Cepat Demo"** di halaman login untuk memudahkan penguji/dosen penguji beralih peran tanpa repot mengetik.

---

## 🏗️ Struktur Modular Kode

```text
src/
  types/           # Definisi entitas data TypeScript
  utils/           # Formatter Rupiah, kalkulasi tanggal, ID generator
  services/        # Business logic: inventory, pricing, order, reports
  contexts/        # State: ThemeContext, AuthContext, CartContext, StoreContext
  components/
    common/        # Button, Badge, Modal, Input, EmptyState
    layout/        # Header, Footer, TopBanner, AdminSidebar
    product/       # ProductCard, PriceInfoCard, SaleOptionSelector
    cart/          # CartItemRow, CartSummaryCard
    admin/         # MetricCard, StockBadge, AdminHeader
  pages/
    Home/          # Beranda toko
    Products/      # Katalog produk dengan filter & sort
    ProductDetail/ # Detail produk & pemilih opsi kemasan
    Cart/          # Keranjang belanja
    Checkout/      # Formulir checkout & alamat
    Payment/       # Halaman simulasi pembayaran (15 min hold)
    Orders/        # Riwayat pesanan pembeli
    About/         # Informasi Tentang Warung Pojok
    Contact/       # Halaman kontak toko
    Auth/          # Halaman masuk & registrasi
    Admin/         # Panel operasional toko (Dashboard, Produk, Stok, Pesanan, Laporan, Pengaturan)
```

---

## ⚠️ Batasan & Catatan Penting
- **Pembayaran Murni Simulasi**: Tidak ada integrasi payment gateway komersial atau pemrosesan kartu/rekening sungguhan.
- **Penahanan Stok 15 Menit**: Dikelola secara otomatis dan tervalidasi on-demand saat halaman pesanan dibuka atau checkout diproses.
