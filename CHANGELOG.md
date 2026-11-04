# CHANGELOG — Warung Pojok

## [1.0.1] - 2026-11-04
### Diperbaiki
- Konfigurasi dev server pada `vite.config.ts`: penambahan port 3000, host `0.0.0.0`, `cors: true`, dan `allowedHosts: true as const` untuk memastikan kompatibilitas akses melalui domain proxy Google AI Studio / Cloud Run.
- Server pengembangan telah di-restart dan terverifikasi berjalan lancar.

## [1.0.0] - 2026-11-03
### Ditambahkan
- **Fondasi Proyek & Desain**:
  - Konfigurasi tema dual-mode (Light / Dark) dengan token semantic Warung Pojok (`--color-primary`, `--color-bg-base`, `--color-promo`, dll).
  - Tipografi Google Fonts *Plus Jakarta Sans* & *JetBrains Mono*.
  - Sinkronisasi metadata aplikasi dan `index.html`.
- **Modul Domain & Tipe TypeScript**:
  - Entitas `Product`, `SaleOption`, `BaseUnit`, `Category`, `Order`, `OrderItem`, `StockMovement`, `Expense`, `PriceHistory`, `StoreSettings`, `User`.
- **Layanan Bisnis (Services)**:
  - `pricingService`: Kalkulasi harga satuan, diskon, paket hemat, dan ongkos kirim.
  - `inventoryService`: Operasi atomik stok fisik (`onHandQtyBase`), stok ditahan (`reservedQtyBase`), barang masuk/keluar, audit trail mutasi stok, dan pembatalan otomatis stok kedaluwarsa 15 menit.
  - `orderService`: Pembuatan nomor referensi unik pesanan (`WP-YYYYMMDD-XXXX`), checkout atomik, validasi ketersediaan stok, dan simulasi pembayaran demo.
  - `reportService`: Kalkulasi laba kotor, HPP dari modal snapshot historis, pengeluaran operasional, dan laba bersih.
- **Storefront Pembeli (Sesuai Referensi Visual)**:
  - Top announcement banner (jam buka, nomor CS, promo gratis ongkir).
  - Header navigasi responsif dengan lokasi pengantaran, pencarian, menu, keranjang belanja, toggle dark mode, dan akses login.
  - Halaman Beranda dengan Hero 2 kolom, kartu "Info Harga Hari Ini" (live update data admin), ikon kategori, promo murah mantap, produk terlaris tetangga, dan keunggulan toko.
  - Halaman Katalog & Kategori dengan filter sidebar merek, rentang harga, penawaran khusus, toggle stok tersedia, dan pengurutan.
  - Halaman Detail Produk dengan pemilih opsi satuan/paket hemat (eceran, renceng, paket 3 sachet, timbangan kg/gram), stepper kuantitas, estimasi pengantaran, jaminan mutu, dan tab deskripsi/penyimpanan.
  - Halaman Keranjang Belanja dengan progress gratis ongkir tetangga, opsi kemasan, catatan khusus per produk, input kupon diskon, kalkulasi biaya kirim, dan tombol lanjut ke pembayaran.
  - Halaman Checkout dengan opsi Diantar (Delivery) / Ambil Sendiri (Pickup), input alamat & catatan, dan persetujuan simulasi demo.
  - Halaman Pembayaran Simulasi dengan peringatan banner SIMULASI, hitung mundur kedaluwarsa 15 menit, tombol simulasi pembayaran lunas, dan tombol pembatalan pesanan.
  - Halaman Riwayat & Detail Pesanan Pembeli.
  - Halaman Tentang Kami & Kontak Toko.
- **Dashboard & Operasional Admin**:
  - Dashboard ringkasan KPI (omzet lunas simulasi, pesanan aktif, stok menipis, pengeluaran, estimasi laba).
  - CRUD Produk & Kategori dengan konfigurasi multi-opsi jual dan harga modal.
  - Modul Persediaan & Stok (Catat Barang Masuk, Barang Keluar Manual, Penyesuaian, Riwayat Mutasi Lengkap).
  - Manajemen Pesanan & Pembaruan Status Operasional.
  - Pencatatan Pengeluaran Operasional Toko.
  - Laporan Penjualan, HPP, & Estimasi Laba Bersih dengan filter tanggal.
  - Manajemen Riwayat Perubahan Harga (untuk kartu Info Harga Hari Ini).
  - Pengaturan Informasi Toko (Nama, Alamat, Jam Operasional, Aturan Ongkir, Kontak WhatsApp).
