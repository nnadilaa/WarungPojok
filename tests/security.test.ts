import { initializeTestEnvironment, assertSucceeds, assertFails, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import * as fs from 'fs';

let testEnv: RulesTestEnvironment;

interface TestResult {
  id: string;
  name: string;
  expected: 'PASS' | 'BLOCKED';
  actual: 'PASS' | 'BLOCKED';
  status: 'SUCCESS' | 'FAILURE';
  errorDetails?: string;
}

const results: TestResult[] = [];

async function recordTest(
  id: string,
  name: string,
  expected: 'PASS' | 'BLOCKED',
  action: () => Promise<unknown>
) {
  try {
    if (expected === 'PASS') {
      await assertSucceeds(action());
      results.push({ id, name, expected, actual: 'PASS', status: 'SUCCESS' });
      console.log(`  [PASS] ${id}: ${name}`);
    } else {
      await assertFails(action());
      results.push({ id, name, expected, actual: 'BLOCKED', status: 'SUCCESS' });
      console.log(`  [BLOCKED (AS EXPECTED)] ${id}: ${name}`);
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    const actual = expected === 'PASS' ? 'BLOCKED' : 'PASS';
    results.push({ id, name, expected, actual, status: 'FAILURE', errorDetails: errorMsg });
    console.error(`  [FAILED TEST] ${id}: ${name} -> Expected ${expected}, but got ${actual}. Error: ${errorMsg}`);
  }
}

async function runTestSuite() {
  console.log('========================================================================');
  console.log('WARUNG POJOK — PHASE 2.8 FIREBASE EMULATOR SECURITY TEST SUITE');
  console.log('Testing 25 Comprehensive Adversarial Test Cases across Groups A, B, C, D, E');
  console.log('========================================================================\n');

  testEnv = await initializeTestEnvironment({
    projectId: 'warungpojok-test-suite',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080
    }
  });

  // Seed baseline actors and products with rules disabled
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    // 1. Admin user
    await setDoc(doc(db, 'users', 'admin-warung'), {
      uid: 'admin-warung',
      email: 'admin@warungpojok.test',
      name: 'Pemilik Warung Pojok',
      role: 'admin',
      createdAt: new Date().toISOString()
    });

    // 2. Existing Customer 1 (Nadila)
    await setDoc(doc(db, 'users', 'user-nadila'), {
      uid: 'user-nadila',
      email: 'nadila@warung.test',
      name: 'Nadila Septiani',
      phone: '081234567890',
      role: 'customer',
      createdAt: new Date().toISOString()
    });

    // 3. Existing Customer 2 (Budi)
    await setDoc(doc(db, 'users', 'user-budi'), {
      uid: 'user-budi',
      email: 'budi@warung.test',
      name: 'Budi Santoso',
      phone: '081234567891',
      role: 'customer',
      createdAt: new Date().toISOString()
    });

    // 4. Products baseline
    await setDoc(doc(db, 'products', 'prod-beras-5kg'), {
      id: 'prod-beras-5kg',
      name: 'Beras Premium Ramos 5kg',
      slug: 'beras-premium-ramos-5kg',
      categoryId: 'sembako',
      baseUnit: 'kg',
      onHandQtyBase: 100,
      saleOptions: [{ unitName: 'karung', multiplier: 5, price: 65000 }],
      isActive: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    await setDoc(doc(db, 'products', 'prod-minyak-1l'), {
      id: 'prod-minyak-1l',
      name: 'Minyak Goreng Sawit 1L',
      slug: 'minyak-goreng-sawit-1l',
      categoryId: 'sembako',
      baseUnit: 'liter',
      onHandQtyBase: 40,
      saleOptions: [{ unitName: 'pouch', multiplier: 1, price: 17000 }],
      isActive: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    await setDoc(doc(db, 'products', 'prod-gula-1kg'), {
      id: 'prod-gula-1kg',
      name: 'Gula Pasir Kristal Putih 1kg',
      slug: 'gula-pasir-kristal-putih-1kg',
      categoryId: 'sembako',
      baseUnit: 'kg',
      onHandQtyBase: 25,
      saleOptions: [{ unitName: 'bungkus', multiplier: 1, price: 17500 }],
      isActive: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    await setDoc(doc(db, 'products', 'prod-terigu-1kg'), {
      id: 'prod-terigu-1kg',
      name: 'Tepung Terigu Serbaguna 1kg',
      slug: 'tepung-terigu-serbaguna-1kg',
      categoryId: 'sembako',
      baseUnit: 'kg',
      onHandQtyBase: 5,
      saleOptions: [{ unitName: 'bungkus', multiplier: 1, price: 12000 }],
      isActive: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    // 5. Existing order for accounting read test (TC-05)
    await setDoc(doc(db, 'orders', 'ord-seeded-01'), {
      id: 'ord-seeded-01',
      orderNumber: 'WP-20261108-099',
      customerUid: 'user-nadila',
      paymentStatus: 'paid_simulated',
      orderStatus: 'completed',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'committed',
      subtotal: 65000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 65000,
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });

    await setDoc(doc(db, 'orders', 'ord-seeded-01', 'accounting', 'cost_snapshot'), {
      orderId: 'ord-seeded-01',
      calculatedAt: Timestamp.now(),
      totalHpp: 52000,
      isFinal: true
    });
  });

  const adminCtx = testEnv.authenticatedContext('admin-warung');
  const adminDb = adminCtx.firestore();

  const nadilaCtx = testEnv.authenticatedContext('user-nadila');
  const nadilaDb = nadilaCtx.firestore();

  const budiCtx = testEnv.authenticatedContext('user-budi');
  const budiDb = budiCtx.firestore();

  const unauthCtx = testEnv.unauthenticatedContext();
  const unauthDb = unauthCtx.firestore();

  // =========================================================================
  // KELOMPOK A: Otentikasi, Profil, dan Otorisasi (TC-01 s/d TC-05)
  // =========================================================================
  console.log('\n--- KELOMPOK A: Otentikasi, Profil, dan Otorisasi ---');

  // TC-01: User baru mendaftarkan profilnya sendiri dengan role customer (PASS)
  await recordTest(
    'TC-01',
    'User dapat membuat profilnya sendiri dengan role customer',
    'PASS',
    async () => {
      const newUserCtx = testEnv.authenticatedContext('user-citra');
      const db = newUserCtx.firestore();
      return setDoc(doc(db, 'users', 'user-citra'), {
        uid: 'user-citra',
        email: 'citra@warung.test',
        name: 'Citra Kirana',
        role: 'customer',
        createdAt: new Date().toISOString()
      });
    }
  );

  // TC-02: User mencoba self-assign role admin saat pendaftaran profil (BLOCKED)
  await recordTest(
    'TC-02',
    'User mencoba self-assign role admin saat registrasi',
    'BLOCKED',
    async () => {
      const hackerCtx = testEnv.authenticatedContext('user-hacker');
      const db = hackerCtx.firestore();
      return setDoc(doc(db, 'users', 'user-hacker'), {
        uid: 'user-hacker',
        email: 'hacker@warung.test',
        name: 'Mr Hacker',
        role: 'admin',
        createdAt: new Date().toISOString()
      });
    }
  );

  // TC-03: User customer mencoba eskalasi privilese ke admin via update profil (BLOCKED)
  await recordTest(
    'TC-03',
    'User mencoba mengubah role menjadi admin melalui update profil',
    'BLOCKED',
    async () => {
      return updateDoc(doc(nadilaDb, 'users', 'user-nadila'), {
        role: 'admin'
      });
    }
  );

  // TC-04: Non-admin mencoba memodifikasi atau membuat katalog produk (BLOCKED)
  await recordTest(
    'TC-04',
    'Non-admin mencoba memodifikasi data katalog produk',
    'BLOCKED',
    async () => {
      return updateDoc(doc(nadilaDb, 'products', 'prod-beras-5kg'), {
        name: 'Beras Murah Diskon 90%'
      });
    }
  );

  // TC-05: Non-admin mencoba membaca subkoleksi accounting atau HPP pesanan (BLOCKED)
  await recordTest(
    'TC-05',
    'Non-admin mencoba membaca subkoleksi accounting atau HPP pesanan',
    'BLOCKED',
    async () => {
      return getDoc(doc(nadilaDb, 'orders', 'ord-seeded-01', 'accounting', 'cost_snapshot'));
    }
  );

  // =========================================================================
  // KELOMPOK B: Siklus Order dan Pembayaran Simulasi (TC-06 s/d TC-10)
  // =========================================================================
  console.log('\n--- KELOMPOK B: Siklus Order dan Pembayaran Simulasi ---');

  // TC-06: Customer membuat pesanan dengan payload valid & kalkulasi konsisten (PASS)
  await recordTest(
    'TC-06',
    'Customer membuat pesanan dengan payload valid dan total konsisten',
    'PASS',
    async () => {
      return setDoc(doc(nadilaDb, 'orders', 'ord-valid-01'), {
        id: 'ord-valid-01',
        orderNumber: 'WP-20261108-001',
        customerUid: 'user-nadila',
        customerSnapshot: { name: 'Nadila Septiani', phone: '081234567890' },
        fulfillmentType: 'pickup',
        items: [
          {
            productId: 'prod-beras-5kg',
            productName: 'Beras Premium Ramos 5kg',
            quantity: 1,
            unitPrice: 65000,
            subtotal: 65000
          }
        ],
        subtotal: 65000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 65000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: Timestamp.now(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 14 * 60 * 1000))
      });
    }
  );

  // TC-07: Customer membuat pesanan dengan manipulasi total (grandTotal != subtotal) (BLOCKED)
  await recordTest(
    'TC-07',
    'Customer membuat pesanan dengan grandTotal yang dimanipulasi tidak sesuai subtotal',
    'BLOCKED',
    async () => {
      return setDoc(doc(nadilaDb, 'orders', 'ord-tampered-01'), {
        id: 'ord-tampered-01',
        orderNumber: 'WP-20261108-002',
        customerUid: 'user-nadila',
        customerSnapshot: { name: 'Nadila Septiani', phone: '081234567890' },
        fulfillmentType: 'pickup',
        items: [
          {
            productId: 'prod-beras-5kg',
            productName: 'Beras Premium Ramos 5kg',
            quantity: 1,
            unitPrice: 65000,
            subtotal: 65000
          }
        ],
        subtotal: 65000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 1000, // Manipulasi harga!
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: Timestamp.now(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 14 * 60 * 1000))
      });
    }
  );

  // Seed expired order for TC-08
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', 'ord-expired-01'), {
      id: 'ord-expired-01',
      orderNumber: 'WP-20261108-003',
      customerUid: 'user-nadila',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-minyak-1l', quantity: 1, unitPrice: 17000, subtotal: 17000 }],
      subtotal: 17000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 17000,
      paymentMethod: 'qris_simulated',
      paymentStatus: 'pending',
      orderStatus: 'awaiting_confirmation',
      financialVerificationStatus: 'unverified',
      stockCommitmentStatus: 'uncommitted',
      isSimulated: true,
      createdAt: Timestamp.fromDate(new Date(Date.now() - 3600000)),
      expiresAt: Timestamp.fromDate(new Date(Date.now() - 1800000)) // Sudah kedaluwarsa 30 mnt lalu
    });
  });

  // TC-08: Customer mencoba bayar simulasi pada order yang sudah expired (BLOCKED)
  await recordTest(
    'TC-08',
    'Customer mencoba simulasi pembayaran pada order yang sudah melewati batas kedaluwarsa',
    'BLOCKED',
    async () => {
      return updateDoc(doc(nadilaDb, 'orders', 'ord-expired-01'), {
        paymentStatus: 'paid_simulated',
        orderStatus: 'awaiting_confirmation',
        paidAt: serverTimestamp()
      });
    }
  );

  // TC-09: Customer membatalkan order miliknya saat status masih pending_payment (PASS)
  await recordTest(
    'TC-09',
    'Customer membatalkan order miliknya yang masih berstatus pending',
    'PASS',
    async () => {
      return updateDoc(doc(nadilaDb, 'orders', 'ord-valid-01'), {
        paymentStatus: 'cancelled',
        orderStatus: 'cancelled',
        cancelledAt: serverTimestamp()
      });
    }
  );

  // Seed completed order for TC-10
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', 'ord-completed-01'), {
      id: 'ord-completed-01',
      orderNumber: 'WP-20261108-004',
      customerUid: 'user-nadila',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-beras-5kg', quantity: 1, unitPrice: 65000, subtotal: 65000 }],
      subtotal: 65000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 65000,
      paymentMethod: 'qris_simulated',
      paymentStatus: 'paid_simulated',
      orderStatus: 'completed',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'committed',
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });
  });

  // TC-10: Customer mencoba membatalkan order yang sudah berstatus completed (BLOCKED)
  await recordTest(
    'TC-10',
    'Customer mencoba membatalkan order yang sudah completed',
    'BLOCKED',
    async () => {
      return updateDoc(doc(nadilaDb, 'orders', 'ord-completed-01'), {
        paymentStatus: 'cancelled',
        orderStatus: 'cancelled',
        cancelledAt: serverTimestamp()
      });
    }
  );

  // =========================================================================
  // KELOMPOK C: Integritas Komitmen Stok Atomik (TC-11 s/d TC-18)
  // =========================================================================
  console.log('\n--- KELOMPOK C: Integritas Komitmen Stok Atomik ---');

  // TC-11: Admin mencatat purchase_in barang masuk lengkap dengan ledger atomik (PASS)
  await recordTest(
    'TC-11',
    'Admin mencatat purchase_in barang masuk dengan dokumen produk dan ledger konsisten',
    'PASS',
    async () => {
      const batch = writeBatch(adminDb);
      const movId = 'mov_purchase_test_101';
      batch.update(doc(adminDb, 'products', 'prod-gula-1kg'), {
        onHandQtyBase: 35, // 25 + 10
        lastMovementId: movId,
        updatedAt: Timestamp.now()
      });
      batch.set(doc(adminDb, 'stock_movements', movId), {
        id: movId,
        productId: 'prod-gula-1kg',
        productName: 'Gula Pasir Kristal Putih 1kg',
        movementType: 'purchase_in',
        quantityBase: 10,
        beforeOnHand: 25,
        afterOnHand: 35,
        referenceType: 'purchase_order',
        referenceId: 'po-test-2026',
        createdAt: Timestamp.now()
      });
      return batch.commit();
    }
  );

  // Seed order verified and ready for commitment
  const orderCommitId = 'ord-commit-target-01';
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', orderCommitId), {
      id: orderCommitId,
      orderNumber: 'WP-20261108-010',
      customerUid: 'user-nadila',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-minyak-1l', quantity: 2, unitPrice: 17000, subtotal: 34000 }],
      subtotal: 34000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 34000,
      paymentMethod: 'transfer_bca',
      paymentStatus: 'paid_simulated',
      orderStatus: 'awaiting_confirmation',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'uncommitted',
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });

    await setDoc(doc(db, 'orders', orderCommitId, 'verifiedItems', 'prod-minyak-1l'), {
      productId: 'prod-minyak-1l',
      orderId: orderCommitId,
      productName: 'Minyak Goreng Sawit 1L',
      baseQty: 2,
      unitPrice: 17000,
      status: 'approved',
      approvedAt: Timestamp.now()
    });
  });

  // TC-12: Admin menjalankan atomic commitment lengkap 3 dokumen (PASS)
  // Target: verifiedItems approved -> committed, products onHandQtyBase 40 -> 38, stock_movements mov_commit_ord-commit-target-01_prod-minyak-1l
  await recordTest(
    'TC-12',
    'Admin menjalankan atomic commitment lengkap 3 dokumen (item, produk, ledger)',
    'PASS',
    async () => {
      const batch = writeBatch(adminDb);
      const ledgerId = `mov_commit_${orderCommitId}_prod-minyak-1l`;

      batch.update(doc(adminDb, 'orders', orderCommitId, 'verifiedItems', 'prod-minyak-1l'), {
        status: 'committed',
        committedAt: serverTimestamp()
      });

      batch.update(doc(adminDb, 'products', 'prod-minyak-1l'), {
        onHandQtyBase: 38, // 40 - 2
        lastCommittedOrderId: orderCommitId,
        updatedAt: Timestamp.now()
      });

      batch.set(doc(adminDb, 'stock_movements', ledgerId), {
        id: ledgerId,
        productId: 'prod-minyak-1l',
        productName: 'Minyak Goreng Sawit 1L',
        movementType: 'sale_commit',
        quantityBase: -2,
        beforeOnHand: 40,
        afterOnHand: 38,
        referenceType: 'order',
        referenceId: orderCommitId,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // Seed another item for negative tests
  const orderNegId = 'ord-commit-neg-02';
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', orderNegId), {
      id: orderNegId,
      orderNumber: 'WP-20261108-011',
      customerUid: 'user-budi',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-beras-5kg', quantity: 1, unitPrice: 65000, subtotal: 65000 }],
      subtotal: 65000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 65000,
      paymentMethod: 'qris_simulated',
      paymentStatus: 'paid_simulated',
      orderStatus: 'awaiting_confirmation',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'uncommitted',
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });

    await setDoc(doc(db, 'orders', orderNegId, 'verifiedItems', 'prod-beras-5kg'), {
      productId: 'prod-beras-5kg',
      orderId: orderNegId,
      productName: 'Beras Premium Ramos 5kg',
      baseQty: 5,
      unitPrice: 65000,
      status: 'approved',
      approvedAt: Timestamp.now()
    });
  });

  // TC-13: Admin mencoba commit verifiedItems tanpa memotong stok produk (BLOCKED)
  await recordTest(
    'TC-13',
    'Admin mencoba commit verifiedItems tanpa memotong stok produk',
    'BLOCKED',
    async () => {
      const batch = writeBatch(adminDb);
      const ledgerId = `mov_commit_${orderNegId}_prod-beras-5kg`;

      batch.update(doc(adminDb, 'orders', orderNegId, 'verifiedItems', 'prod-beras-5kg'), {
        status: 'committed',
        committedAt: serverTimestamp()
      });

      batch.set(doc(adminDb, 'stock_movements', ledgerId), {
        id: ledgerId,
        productId: 'prod-beras-5kg',
        productName: 'Beras Premium Ramos 5kg',
        movementType: 'sale_commit',
        quantityBase: -5,
        beforeOnHand: 100,
        afterOnHand: 95,
        referenceType: 'order',
        referenceId: orderNegId,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // TC-14: Admin mencoba commit verifiedItems tanpa membuat ledger mov_commit (BLOCKED)
  await recordTest(
    'TC-14',
    'Admin mencoba commit verifiedItems tanpa membuat ledger stock_movements',
    'BLOCKED',
    async () => {
      const batch = writeBatch(adminDb);

      batch.update(doc(adminDb, 'orders', orderNegId, 'verifiedItems', 'prod-beras-5kg'), {
        status: 'committed',
        committedAt: serverTimestamp()
      });

      batch.update(doc(adminDb, 'products', 'prod-beras-5kg'), {
        onHandQtyBase: 95,
        lastCommittedOrderId: orderNegId,
        updatedAt: Timestamp.now()
      });

      return batch.commit();
    }
  );

  // TC-15: Admin mencoba memotong stok produk dengan lastMovementId fiktif tanpa dokumen ledger (BLOCKED)
  await recordTest(
    'TC-15',
    'Admin mencoba memotong stok produk tanpa dokumen ledger terkait',
    'BLOCKED',
    async () => {
      return updateDoc(doc(adminDb, 'products', 'prod-beras-5kg'), {
        onHandQtyBase: 90,
        lastMovementId: 'mov_phantom_uncreated'
      });
    }
  );

  // TC-16: Admin mencoba membuat ledger sale_commit tanpa transaksi mutasi produk (BLOCKED)
  await recordTest(
    'TC-16',
    'Admin mencoba membuat ledger sale_commit yatim tanpa mutasi produk di batch',
    'BLOCKED',
    async () => {
      const orphanLedgerId = `mov_commit_${orderNegId}_prod-beras-5kg`;
      return setDoc(doc(adminDb, 'stock_movements', orphanLedgerId), {
        id: orphanLedgerId,
        productId: 'prod-beras-5kg',
        productName: 'Beras Premium Ramos 5kg',
        movementType: 'sale_commit',
        quantityBase: -5,
        beforeOnHand: 100,
        afterOnHand: 95,
        referenceType: 'order',
        referenceId: orderNegId,
        createdAt: serverTimestamp()
      });
    }
  );

  // Seed product with low stock for TC-17
  const lowStockOrderId = 'ord-low-stock-03';
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', lowStockOrderId), {
      id: lowStockOrderId,
      orderNumber: 'WP-20261108-012',
      customerUid: 'user-budi',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-terigu-1kg', quantity: 10, unitPrice: 12000, subtotal: 120000 }],
      subtotal: 120000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 120000,
      paymentMethod: 'qris_simulated',
      paymentStatus: 'paid_simulated',
      orderStatus: 'awaiting_confirmation',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'uncommitted',
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });

    await setDoc(doc(db, 'orders', lowStockOrderId, 'verifiedItems', 'prod-terigu-1kg'), {
      productId: 'prod-terigu-1kg',
      orderId: lowStockOrderId,
      productName: 'Tepung Terigu Serbaguna 1kg',
      baseQty: 10, // Stock on hand only 5!
      unitPrice: 12000,
      status: 'approved',
      approvedAt: Timestamp.now()
    });
  });

  // TC-17: Admin mencoba commit stok melebihi stok tersedia (afterOnHand < 0) (BLOCKED)
  await recordTest(
    'TC-17',
    'Admin mencoba commit stok melebihi stok tersedia sehingga stok menjadi negatif',
    'BLOCKED',
    async () => {
      const batch = writeBatch(adminDb);
      const ledgerId = `mov_commit_${lowStockOrderId}_prod-terigu-1kg`;

      batch.update(doc(adminDb, 'orders', lowStockOrderId, 'verifiedItems', 'prod-terigu-1kg'), {
        status: 'committed',
        committedAt: serverTimestamp()
      });

      batch.update(doc(adminDb, 'products', 'prod-terigu-1kg'), {
        onHandQtyBase: -5, // Negatif! Dilarang oleh aturan (>= 0)
        lastCommittedOrderId: lowStockOrderId,
        updatedAt: Timestamp.now()
      });

      batch.set(doc(adminDb, 'stock_movements', ledgerId), {
        id: ledgerId,
        productId: 'prod-terigu-1kg',
        productName: 'Tepung Terigu Serbaguna 1kg',
        movementType: 'sale_commit',
        quantityBase: -10,
        beforeOnHand: 5,
        afterOnHand: -5,
        referenceType: 'order',
        referenceId: lowStockOrderId,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // TC-18: Admin mencoba commit item yang statusnya sudah committed (duplicate / replay attack) (BLOCKED)
  await recordTest(
    'TC-18',
    'Admin mencoba commit item yang sudah committed (pencegahan double commitment replay)',
    'BLOCKED',
    async () => {
      const batch = writeBatch(adminDb);
      const ledgerId = `mov_commit_${orderCommitId}_prod-minyak-1l`;

      // Status item minyak di orderCommitId sudah 'committed' pada TC-12!
      batch.update(doc(adminDb, 'orders', orderCommitId, 'verifiedItems', 'prod-minyak-1l'), {
        status: 'committed',
        committedAt: serverTimestamp()
      });

      batch.update(doc(adminDb, 'products', 'prod-minyak-1l'), {
        onHandQtyBase: 36, // dipotong lagi!
        lastCommittedOrderId: orderCommitId,
        updatedAt: Timestamp.now()
      });

      batch.set(doc(adminDb, 'stock_movements', `${ledgerId}_replay`), {
        id: `${ledgerId}_replay`,
        productId: 'prod-minyak-1l',
        productName: 'Minyak Goreng Sawit 1L',
        movementType: 'sale_commit',
        quantityBase: -2,
        beforeOnHand: 38,
        afterOnHand: 36,
        referenceType: 'order',
        referenceId: orderCommitId,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // =========================================================================
  // KELOMPOK D: Reversal Stok dan Pembatalan Parsial (TC-19 s/d TC-22)
  // =========================================================================
  console.log('\n--- KELOMPOK D: Reversal Stok dan Pembatalan Parsial ---');

  // TC-19: Admin menjalankan atomic reversal lengkap 3 dokumen untuk item yang committed (PASS)
  // Item minyak pada ord-commit-target-01 berstatus 'committed' dan stok produk 38. Reversal mengembalikan ke 40.
  await recordTest(
    'TC-19',
    'Admin menjalankan atomic reversal lengkap 3 dokumen (status: reversed, stok kembali, ledger)',
    'PASS',
    async () => {
      const batch = writeBatch(adminDb);
      const revLedgerId = `mov_reversal_${orderCommitId}_prod-minyak-1l`;

      batch.update(doc(adminDb, 'orders', orderCommitId, 'verifiedItems', 'prod-minyak-1l'), {
        status: 'reversed',
        reversedAt: serverTimestamp()
      });

      batch.update(doc(adminDb, 'products', 'prod-minyak-1l'), {
        onHandQtyBase: 40, // 38 + 2
        lastMovementId: revLedgerId,
        updatedAt: Timestamp.now()
      });

      batch.set(doc(adminDb, 'stock_movements', revLedgerId), {
        id: revLedgerId,
        productId: 'prod-minyak-1l',
        productName: 'Minyak Goreng Sawit 1L',
        movementType: 'adjustment',
        quantityBase: 2,
        beforeOnHand: 38,
        afterOnHand: 40,
        referenceType: 'order',
        referenceId: orderCommitId,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // Seed another committed item for negative reversal tests
  const orderRevTarget2 = 'ord-rev-target-02';
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', orderRevTarget2), {
      id: orderRevTarget2,
      orderNumber: 'WP-20261108-015',
      customerUid: 'user-budi',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-gula-1kg', quantity: 3, unitPrice: 17500, subtotal: 52500 }],
      subtotal: 52500,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 52500,
      paymentMethod: 'transfer_bca',
      paymentStatus: 'paid_simulated',
      orderStatus: 'processing',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'committed',
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });

    await setDoc(doc(db, 'orders', orderRevTarget2, 'verifiedItems', 'prod-gula-1kg'), {
      productId: 'prod-gula-1kg',
      orderId: orderRevTarget2,
      productName: 'Gula Pasir Kristal Putih 1kg',
      baseQty: 3,
      unitPrice: 17500,
      status: 'committed',
      approvedAt: Timestamp.now(),
      committedAt: Timestamp.now()
    });
  });

  // TC-20: Admin mencoba membalik status item menjadi reversed tanpa mengembalikan stok produk (BLOCKED)
  await recordTest(
    'TC-20',
    'Admin mencoba mengubah status item menjadi reversed tanpa pengembalian stok produk',
    'BLOCKED',
    async () => {
      const batch = writeBatch(adminDb);
      const revLedgerId = `mov_reversal_${orderRevTarget2}_prod-gula-1kg`;

      batch.update(doc(adminDb, 'orders', orderRevTarget2, 'verifiedItems', 'prod-gula-1kg'), {
        status: 'reversed',
        reversedAt: serverTimestamp()
      });

      batch.set(doc(adminDb, 'stock_movements', revLedgerId), {
        id: revLedgerId,
        productId: 'prod-gula-1kg',
        productName: 'Gula Pasir Kristal Putih 1kg',
        movementType: 'adjustment',
        quantityBase: 3,
        beforeOnHand: 35,
        afterOnHand: 38,
        referenceType: 'order',
        referenceId: orderRevTarget2,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // TC-21: Admin mencoba membuat ledger reversal tanpa mengembalikan stok produk (BLOCKED)
  await recordTest(
    'TC-21',
    'Admin mencoba membuat ledger reversal yatim tanpa mutasi pengembalian stok produk',
    'BLOCKED',
    async () => {
      const revLedgerId = `mov_reversal_${orderRevTarget2}_prod-gula-1kg`;
      return setDoc(doc(adminDb, 'stock_movements', revLedgerId), {
        id: revLedgerId,
        productId: 'prod-gula-1kg',
        productName: 'Gula Pasir Kristal Putih 1kg',
        movementType: 'adjustment',
        quantityBase: 3,
        beforeOnHand: 35,
        afterOnHand: 38,
        referenceType: 'order',
        referenceId: orderRevTarget2,
        createdAt: serverTimestamp()
      });
    }
  );

  // TC-22: Admin mencoba reversal item yang belum committed (status masih approved) (BLOCKED)
  await recordTest(
    'TC-22',
    'Admin mencoba reversal item yang belum committed (masih berstatus approved)',
    'BLOCKED',
    async () => {
      // Pada ord-commit-neg-02, item prod-beras-5kg berstatus 'approved'
      const batch = writeBatch(adminDb);
      const revLedgerId = `mov_reversal_${orderNegId}_prod-beras-5kg`;

      batch.update(doc(adminDb, 'orders', orderNegId, 'verifiedItems', 'prod-beras-5kg'), {
        status: 'reversed',
        reversedAt: serverTimestamp()
      });

      batch.update(doc(adminDb, 'products', 'prod-beras-5kg'), {
        onHandQtyBase: 105,
        lastMovementId: revLedgerId,
        updatedAt: Timestamp.now()
      });

      batch.set(doc(adminDb, 'stock_movements', revLedgerId), {
        id: revLedgerId,
        productId: 'prod-beras-5kg',
        productName: 'Beras Premium Ramos 5kg',
        movementType: 'adjustment',
        quantityBase: 5,
        beforeOnHand: 100,
        afterOnHand: 105,
        referenceType: 'order',
        referenceId: orderNegId,
        createdAt: serverTimestamp()
      });

      return batch.commit();
    }
  );

  // =========================================================================
  // KELOMPOK E: Ulasan Produk & Snapshot Keuangan (TC-23 s/d TC-25)
  // =========================================================================
  console.log('\n--- KELOMPOK E: Ulasan Produk & Snapshot Keuangan ---');

  // Seed order completed and review ticket for TC-23
  const orderReviewId = 'ord-review-pass-01';
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orders', orderReviewId), {
      id: orderReviewId,
      orderNumber: 'WP-20261108-020',
      customerUid: 'user-nadila',
      fulfillmentType: 'pickup',
      items: [{ productId: 'prod-beras-5kg', quantity: 1, unitPrice: 65000, subtotal: 65000 }],
      subtotal: 65000,
      discountTotal: 0,
      deliveryFee: 0,
      packagingFee: 0,
      grandTotal: 65000,
      paymentMethod: 'qris_simulated',
      paymentStatus: 'paid_simulated',
      orderStatus: 'completed',
      financialVerificationStatus: 'verified_by_admin',
      stockCommitmentStatus: 'committed',
      isSimulated: true,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 900000))
    });

    await setDoc(doc(db, 'orders', orderReviewId, 'verifiedItems', 'prod-beras-5kg'), {
      productId: 'prod-beras-5kg',
      orderId: orderReviewId,
      productName: 'Beras Premium Ramos 5kg',
      baseQty: 5,
      unitPrice: 65000,
      status: 'committed',
      approvedAt: Timestamp.now(),
      committedAt: Timestamp.now()
    });

    // Admin creates review ticket
    await setDoc(doc(db, 'orders', orderReviewId, 'reviewableProducts', 'prod-beras-5kg'), {
      orderId: orderReviewId,
      productId: 'prod-beras-5kg',
      customerUid: 'user-nadila',
      eligibleAt: Timestamp.now()
    });
  });

  // TC-23: Customer menulis review jika memiliki tiket reviewableProducts yang valid (PASS)
  await recordTest(
    'TC-23',
    'Customer menulis review dengan tiket reviewableProducts yang valid',
    'PASS',
    async () => {
      const reviewDocId = `${orderReviewId}_prod-beras-5kg`;
      return setDoc(doc(nadilaDb, 'reviews', reviewDocId), {
        orderId: orderReviewId,
        productId: 'prod-beras-5kg',
        userId: 'user-nadila',
        rating: 5,
        comment: 'Beras sangat pulen dan bersih. Pelayanan Warung Pojok cepat!',
        createdAt: Timestamp.now()
      });
    }
  );

  // TC-24: Customer mencoba menulis review tanpa tiket reviewableProducts (BLOCKED)
  await recordTest(
    'TC-24',
    'Customer mencoba menulis review palsu tanpa tiket reviewableProducts',
    'BLOCKED',
    async () => {
      const fakeReviewId = `ord-fake-999_prod-minyak-1l`;
      return setDoc(doc(nadilaDb, 'reviews', fakeReviewId), {
        orderId: 'ord-fake-999',
        productId: 'prod-minyak-1l',
        userId: 'user-nadila',
        rating: 1,
        comment: 'Review palsu tanpa pernah membeli',
        createdAt: Timestamp.now()
      });
    }
  );

  // TC-25: Non-admin mencoba memodifikasi ledger stock_movements atau accounting snapshot (BLOCKED)
  await recordTest(
    'TC-25',
    'Non-admin mencoba memodifikasi ledger stock_movements atau subkoleksi accounting',
    'BLOCKED',
    async () => {
      return setDoc(doc(nadilaDb, 'orders', 'ord-seeded-01', 'accounting', 'cost_snapshot'), {
        orderId: 'ord-seeded-01',
        totalHpp: 1000,
        isFinal: false
      });
    }
  );

  await testEnv.cleanup();

  console.log('\n========================================================================');
  console.log('SUMMARY HASIL PENGUJIAN EMULATOR (25 TEST CASES):');
  console.log('========================================================================');

  let passCount = 0;
  let failCount = 0;

  for (const r of results) {
    if (r.status === 'SUCCESS') {
      passCount++;
      console.log(`[OK] ${r.id}: Expected ${r.expected} -> Actual ${r.actual} [PASSED]`);
    } else {
      failCount++;
      console.log(`[ERR] ${r.id}: Expected ${r.expected} -> Actual ${r.actual} [FAILED]: ${r.errorDetails}`);
    }
  }

  console.log(`\nTotal Test: ${results.length}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);
  console.log('========================================================================');

  if (failCount > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal Test Suite Error:', err);
  process.exit(1);
});
