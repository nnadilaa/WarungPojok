# PROJECT_CONTEXT — Warung Pojok

## 1. Identitas Proyek & Konteks PKL
- **Nama Aplikasi / Toko**: Warung Pojok
- **Judul Laporan PKL**: *Perancangan dan Implementasi Sistem Informasi Persediaan dan Penjualan Berbasis Web pada UMKM Toko Sembako*
- **Tujuan Utama**: Digitalisasi proses pencatatan persediaan, penjualan, dan operasional toko sembako harian dengan alur transparan, terstruktur, dan akurat.
- **Karakteristik Transaksi**: Proyek showcase / PKL. Pembayaran murni **simulasi demo**. Tidak ada uang sungguhan, tidak ada rekening nyata, dan tidak ada QRIS bank yang dapat dipindai.
- **Batasan Biaya**: Prioritas paket gratis (Firebase Spark no-cost / AI Studio Starter Tier jika memenuhi syarat). Dilarang mengaktifkan billing / layanan berbayar tanpa izin.

## 2. Arah Visual & Desain
- Terinspirasi oleh 4 gambar referensi tata letak (Beranda, Kategori/Katalog, Detail Produk, Keranjang).
- **Warna Utama**: Hijau tua / Emerald (`#047857`, `#065f46`, `#10b981`)
- **Warna Pendukung**: Hijau pastel / Sage (`#ecfdf5`, `#d1fae5`)
- **Latar Light Mode**: Warm white / Cream lembut (`#fcfbf7`), bukan putih menyilaukan.
- **Latar Dark Mode**: Charcoal dengan nuansa kehijauan hangat (`#0c1211`, `#131c1a`).
- **Aksen Promo**: Orange hangat (`#ea580c`, `#fb923c`).
- **Tipografi**: Sans-serif modern (*Plus Jakarta Sans*), angka tabular (*JetBrains Mono* / `tabular-nums`).
- **Komponen**: Sudut membulat moderat, border tipis, bayangan lembut, kontras WCAG AA, bebas horizontal overflow di mobile (320px+).

## 3. Logika Inti Persediaan (Inventory Rules)
- **Satuan Dasar**: Integer unit (misal `sachet`, `gram`, `pcs`, `botol`, `karung`) untuk mencegah floating-point rounding error.
- **Model Stok**:
  - `onHandQtyBase`: Stok fisik yang ada di toko.
  - `reservedQtyBase`: Stok yang sedang ditahan oleh pesanan dalam status `pending` (maksimal 15 menit).
  - `availableQtyBase = onHandQtyBase - reservedQtyBase`: Stok yang dapat dibeli oleh pengunjung.
- **Alur Transaksi Stok**:
  1. *Checkout Dibuat*: Cek ketersediaan (`availableQtyBase >= orderQtyBase`). Jika cukup, naikkan `reservedQtyBase` secara atomik.
  2. *Pembayaran Berhasil (Simulasi)*: Kurangi `onHandQtyBase` dan `reservedQtyBase` sebesar kuantitas pesanan. Catat mutasi `sale_commit`.
  3. *Pesanan Batal / Expired (15 Menit)*: Turunkan `reservedQtyBase`. Stok tersedia kembali untuk pembeli lain. Catat mutasi `release`.
  4. *Barang Masuk / Keluar Manual / Penyesuaian*: Memperbarui `onHandQtyBase` dan mencatat `stock_movements`.

## 4. Logika Penjualan, Paket, & Satuan
- Produk dapat memiliki beberapa opsi jual (`saleOptions`).
  - Contoh: Kopi sachet -> 1 Sachet (Rp2.000), Paket 3 Sachet (Rp5.000), 1 Renceng / 10 Sachet (Rp15.000).
  - Contoh: Produk timbangan -> 250g, 500g, 1kg, atau jumlah kustom.
- Harga paket adalah nominal paket pasti yang ditentukan admin, bukan hasil pembulatan otomatis.
- Setiap checkout menyimpan *snapshot* harga jual dan harga modal (`costPerBaseUnitSnapshot`) saat order dibuat, sehingga laporan laba historis tidak berubah ketika harga produk di masa depan diperbarui.

## 5. Laporan & Metrik Finansial
- **Pendapatan / Omzet**: Hanya diakui dari pesanan berstatus `paymentStatus == 'paid_simulated'`.
- **HPP (Harga Pokok Penjualan)**: $\sum (\text{kuantitas unit dasar} \times \text{snapshot harga modal})$.
- **Laba Kotor**: Pendapatan Penjualan - HPP.
- **Estimasi Laba Bersih**: Laba Kotor - Pengeluaran Operasional.
- *Omzet $\neq$ Laba.* Dilarang menampilkan angka palsu atau grafik dekoratif tanpa data transaksi.

## 6. Autentikasi & Otorisasi
- **Pengunjung**: Dapat menjelajah beranda, katalog, promo, info toko, dan menambah keranjang tanpa login.
- **Pembeli**: Login/Register via Firebase Email/Password untuk checkout dan melihat riwayat pesanan.
- **Admin**: Akses panel operasional toko. Role admin tidak boleh dipilih di form registrasi publik. Hanya ditetapkan melalui mekanisme tepercaya.
- **Keamanan**: Aturan otorisasi ditegakkan di backend dan Firestore Security Rules.
