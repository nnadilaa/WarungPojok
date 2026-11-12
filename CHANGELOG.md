# CHANGELOG — Warung Pojok

## [1.6.1] - 2026-11-11
### Diperbaiki & Diaudit
- **Phase 3.6.1 — Security Boundary & Verification Consistency Audit**:
  - Penghapusan Pengecualian Pola Email Registrasi Admin: Menghapus klausul pendaftaran email admin internal (`admin.*@warungpojok.test`) dari `firestore.rules`. Pendaftaran publik mutlak terkunci 100% pada `role: 'customer'`, mencegah pembuatan role admin melalui form registrasi maupun modifikasi SDK klien.
  - Penegakan Integritas Audit Admin (`verifiedBy` & `verifiedAt`): Memperketat `firestore.rules` cabang verifikasi admin dengan mensyaratkan `request.resource.data.verifiedBy == request.auth.uid`, `request.resource.data.verifiedAt == request.time`, serta pembatasan panjang catatan administratif (`adminNote.size() <= 500`).
  - Audit Direct SDK Admin & Trust Boundary: Membuktikan secara empiris bahwa akun admin tepercaya dapat melakukan direct SDK write pada dokumen pesanan, namun UI/layanan `orderVerificationService` secara ketat memblokir persetujuan order `INVALID` atau `UNVERIFIABLE`. Keterbatasan client-side trust boundary didokumentasikan secara transparan tanpa klaim palsu server-authoritative.
  - Validasi Biaya Pengantaran (`deliveryFee`) & Kemasan (`packagingFee`): Mendukung pemeriksaan tarif resmi toko (pickup wajib Rp0, delivery dihitung berdasarkan ambang batas gratis ongkir) dan menandai status `UNVERIFIABLE` apabila biaya tidak dapat dibuktikan dari konfigurasi resmi database.
  - Jaminan Verification Freshness & Proteksi Concurrency: Mengubah fungsi `verifyOrder` dan `rejectOrder` pada `orderVerificationService.ts` menggunakan Firestore `runTransaction`. Sistem membaca ulang pesanan dan seluruh dokumen produk katalog secara transaksional sebelum melakukan penulisan. Jika harga, opsi jual, atau status produk berubah setelah audit UI dibuka, transaksi otomatis dibatalkan. Mengatasi race condition pada dua persetujuan bersamaan.
  - Isolasi Data Pengujian & Perlindungan Akun Utama: Seluruh dokumen pengujian menggunakan prefix terisolasi `ord-vint-` dan akun sementara dibersihkan dalam blok `finally`, sementara akun admin utama (`admin@warungpojok.test`) dijaga dan tidak dihapus.
  - Rangkaian Pengujian Baru: Menambahkan `tests/orderVerificationIntegrity.test.ts` (TC-VINT-01 s/d TC-VINT-30) dengan tingkat kelulusan 100% (30/30 PASSED), diiringi kelulusan 100% pada suite `orderVerification.test.ts` (40/40) dan seluruh rangkaian regresi (`auth`, `products`, `cart`, `orders`).

## [1.6.0] - 2026-11-11
### Ditambahkan & Dimutakhirkan
- **Phase 3.6 — Admin Order Verification & Transaction Integrity Review**:
  - Layanan Verifikasi Independen Admin (`src/services/firebase/orderVerificationService.ts`):
    - Audit independen setiap baris item dalam pesanan terhadap katalog resmi Cloud Firestore (`/products/{productId}`) secara real-time.
    - Pendeteksian diskrepansi harga satuan snapshot vs katalog aktif (`PRICE_MISMATCH`).
    - Validasi eksistensi produk, status keaktifan produk (`isActive`), eksistensi opsi jual (`saleOption`), keaktifan opsi jual, kuantitas integer, dan konsistensi faktor konversi `baseQty`.
    - Rekonsiliasi matematis seluruh komponen finansial: perkalian kuantitas dan harga satuan (`lineTotal`), penjumlahan baris (`subtotal`), diskon (`discountTotal`), ongkos kirim (`deliveryFee`), biaya kemasan (`packagingFee`), dan total akhir (`grandTotal`).
    - Kebijakan fail-closed untuk integritas finansial: jika kupon diskon atau biaya lokal tidak dapat diverifikasi secara independen dari katalog Firestore, pesanan ditandai `UNVERIFIABLE` dan dicegah dari persetujuan otomatis.
    - Evaluasi status kelayakan pesanan: `VALID`, `INVALID`, atau `UNVERIFIABLE`.
    - Transisi status administratif terverifikasi: `financialVerificationStatus: 'verified_by_admin'` dengan pencatatan `verifiedBy` (UID admin), `verifiedAt`, dan `adminNote`.
    - Transisi penolakan administratif: `financialVerificationStatus: 'rejected'`, `orderStatus: 'cancelled'`, dan pencatatan alasan penolakan pada `adminNote`.
  - Pembaruan Antarmuka Admin (`src/pages/Admin/Orders.tsx`):
    - Pengambilan daftar pesanan langsung dari Cloud Firestore melalui `firebaseOrderService.getAllOrdersForAdmin()`.
    - Filter terpadu berdasarkan status pesanan dan status verifikasi finansial.
    - Panel audit inspeksi transaksi pada modal detail pesanan ("Hasil Pemeriksaan Integritas Pesanan (Audit Independen)").
    - Rincian item per item dilengkapi badge status audit (`Sesuai`, `Beda Harga`, `Nonaktif`, dll.).
    - Tombol aksi verifikasi ("Verifikasi & Sahkan") dan penolakan ("Tolak Pesanan") dengan dialog catatan administratif.
  - Penegakan Keamanan & Hak Akses (`firestore.rules`):
    - Penambahan `verifiedBy` ke dalam allowlist pembaruan verifikasi admin (`hasOnly(['financialVerificationStatus', 'verifiedAt', 'verifiedBy', 'updatedAt', 'adminNote'])`).
    - Aturan penciptaan akun admin internal (`admin.*@warungpojok.test`) dengan tetap mengunci pendaftaran publik hanya untuk role `customer`.
    - Pencegahan pelanggan memanipulasi `financialVerificationStatus` atau menyetujui pesanannya sendiri.
  - Batasan Fase (Strict Stop Boundary) Terverifikasi 100%:
    - Tidak ada mutasi stok fisik (`onHandQtyBase` tetap utuh).
    - Tidak ada mutasi stok ditahan (`reservedQtyBase` tetap utuh).
    - 0 dokumen dibuat pada `/stock_movements`.
    - 0 ledger `sale_commit`.
  - Pengujian Komprehensif: Seluruh 40 test case pada `tests/orderVerification.test.ts` (TC-VERIFY-01 s/d TC-VERIFY-40) lulus 100% (40/40), didukung kelulusan 100% pada seluruh rangkaian tes regresi (`tests/auth.test.ts`, `tests/products.test.ts`, `tests/cart.test.ts`, `tests/orders.test.ts`).

## [1.5.1] - 2026-11-10
### Diperbaiki & Diaudit
- **Phase 3.5.1 — Targeted Order Integrity Audit & Correction**:
  - Audit TC-ORDER-11: Mengungkap akar masalah di mana `orderService.ts` sebelumnya melakukan `Math.floor(item.quantity)` sehingga pecahan 2.5 tidak diblokir melainkan dipotong menjadi 2, dan test runner menandai `SUCCESS` secara keliru.
  - Perbaikan Kuantitas & Satuan: Menerapkan validasi integer ketat `Number.isInteger(item.quantity) && item.quantity >= 1` pada `orderService.ts` dan Security Rules (`items[0].quantity is int && items[0].quantity > 0`). Memisahkan `quantity` (banyaknya opsi jual) dan `baseQty` (faktor pengali satuan dasar, diperbolehkan pecahan seperti 0.5 kg).
  - Penghapusan field `undefined` pada `verifiedOrderItems` (`customNote`) untuk mencegah error serialisasi Firestore `setDoc`.
  - Persistensi Idempotency Lintas Refresh: `persistentOrderIdRef` pada `Checkout` kini didukung `sessionStorage` (`wp_active_checkout_order_id`) sehingga reload browser saat checkout mempertahankan ID order yang sama tanpa membuat order duplikat.
  - Penambahan & Pemisahan Test Cases: Memecah TC-ORDER-11 menjadi TC-ORDER-11A (pecahan ditolak), TC-ORDER-11B (integer positif diterima), dan TC-ORDER-11C (baseQty pecahan sah seperti 0.5 kg telur tetap diterima). Menambahkan TC-ORDER-36 s/d TC-ORDER-44 (validasi harga direct write, batas item, pencegahan overwrite, integritas status finansial & komitmen stok, serta pemblokiran bayar pada order expired).
  - Seluruh 46/46 test case lulus secara sah dengan pemisahan eksplisit antara `ExpOp`, `ActOp`, `Assertion`, dan `Final Status`.

## [1.5.0] - 2026-11-10
### Ditambahkan
- **Phase 3.5 — Firestore Order Creation & Customer Order Lifecycle**:
  - `firebaseOrderService` terintegrasi dengan koleksi `/orders/{orderId}` di Cloud Firestore.
  - Snapshot transaksi lengkap: `customerSnapshot`, `items` (snapshot nama, slug, image, option, baseQty, quantity, price, lineTotal), `subtotal`, `discountTotal`, `deliveryFee`, `packagingFee`, `grandTotal`, `fulfillmentType`, `paymentMethod`, `paymentStatus`, `orderStatus`, `financialVerificationStatus`, `stockCommitmentStatus`, `isSimulated`, `createdAt`, `expiresAt`.
  - Authoritative financial recalculation di server/service: kalkulasi harga dan total dihitung ulang secara independen berdasarkan katalog Firestore aktif, mencegah manipulasi harga dari client.
  - Proteksi kerahasiaan HPP: metadata akuntansi (`costPerBaseUnitSnapshot`) ditiadakan dari payload dokumen order pembeli agar HPP tidak bocor ke publik/pembeli.
  - Idempotency & double-click protection pada form checkout dengan persistent order ID reference.
  - Integrasi lifecycle pesanan pelanggan: simulasi pembayaran lunas (`paid_simulated`), pembatalan pesanan sebelum bayar (`cancelled`), dan lazy on-demand order expiry (15 menit).
  - Isolasi kepemilikan dokumen order: pelanggan hanya dapat membaca dan memodifikasi status pesanan miliknya sendiri sesuai aturan allowlist ketat `firestore.rules`.
  - Pembersihan keranjang otomatis di Firestore hanya dieksekusi setelah pembuatan pesanan berhasil diverifikasi dan tersimpan.
  - Seluruh 35 test cases pada `tests/orders.test.ts` (TC-ORDER-01 s/d TC-ORDER-35) lulus 100% tanpa regresi pada suite autentikasi, katalog produk, dan keranjang.
  - Batasan fase (Stop Boundary) terbukti aman: `onHandQtyBase` dan `reservedQtyBase` tidak termutasi, 0 mutasi `stock_movements`, dan 0 ledger `sale_commit`.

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
