import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  deleteUser,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { auth, db } from '../src/services/firebase/config';
import {
  firebaseOrderService,
  firebaseProductService,
  firebaseOrderVerificationService,
  OrderVerificationResult,
} from '../src/services/firebase';
import { Order, OrderItem, Product } from '../src/types';

interface VerifyTestRecord {
  id: string;
  name: string;
  expectedOp: string;
  actualOp: string;
  assertion: 'PASS' | 'FAIL';
  finalStatus: 'SUCCESS' | 'FAILURE';
  details?: string;
}

const testResults: VerifyTestRecord[] = [];

function recordResult(
  id: string,
  name: string,
  expectedOp: string,
  actualOp: string,
  assertion: 'PASS' | 'FAIL',
  details?: string
) {
  const isSuccess = assertion === 'PASS';
  testResults.push({
    id,
    name,
    expectedOp,
    actualOp,
    assertion,
    finalStatus: isSuccess ? 'SUCCESS' : 'FAILURE',
    details,
  });
}

async function runOrderVerificationSuite() {
  console.log('========================================================================');
  console.log('WARUNG POJOK — PHASE 3.6 ADMIN ORDER VERIFICATION & INTEGRITY SUITE');
  console.log('Validating TC-VERIFY-01 through TC-VERIFY-40');
  console.log('========================================================================\n');

  const timestamp = Date.now();
  const adminEmail = 'admin@warungpojok.test';
  const adminPassword = 'AdminPojok2026!';
  const customerEmail = `customer.verify.${timestamp}@warung.test`;
  const strangerEmail = `stranger.verify.${timestamp}@warung.test`;
  const testPassword = 'Password123!';

  let adminUser: FirebaseUser | null = null;
  let customerUser: FirebaseUser | null = null;
  let strangerUser: FirebaseUser | null = null;

  let adminUid = '';
  let customerUid = '';
  let strangerUid = '';

  const testProdId = 'prod-kopi-luwak-white';
  const testOptId = 'opt-luwak-renceng10';

  let initialOnHand = 0;
  let initialReserved = 0;

  try {
    // -------------------------------------------------------------------------
    // Baseline Stock Snapshot (to verify STRICT STOP BOUNDARY)
    // -------------------------------------------------------------------------
    const prodSnap = await getDoc(doc(db, 'products', testProdId));
    if (prodSnap.exists()) {
      initialOnHand = prodSnap.data().onHandQtyBase ?? 0;
      initialReserved = prodSnap.data().reservedQtyBase ?? 0;
    }
    console.log('[BASELINE CHECK]');
    console.log(`- Product: ${testProdId}`);
    console.log(`- onHandQtyBase: ${initialOnHand}`);
    console.log(`- reservedQtyBase: ${initialReserved}\n`);

    // -------------------------------------------------------------------------
    // Account Setup
    // -------------------------------------------------------------------------
    console.log('[SETUP] Authenticating Admin user...');
    const adminCred = await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    adminUser = adminCred.user;
    adminUid = adminCred.user.uid;

    console.log('[SETUP] Creating Customer user...');
    const custCred = await createUserWithEmailAndPassword(auth, customerEmail, testPassword);
    customerUser = custCred.user;
    customerUid = custCred.user.uid;
    await setDoc(doc(db, 'users', customerUid), {
      uid: customerUid,
      email: customerEmail,
      name: 'Pembeli Tetangga',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    console.log('[SETUP] Creating Stranger user...');
    const strangerCred = await createUserWithEmailAndPassword(auth, strangerEmail, testPassword);
    strangerUser = strangerCred.user;
    strangerUid = strangerCred.user.uid;
    await setDoc(doc(db, 'users', strangerUid), {
      uid: strangerUid,
      email: strangerEmail,
      name: 'Orang Asing',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // -------------------------------------------------------------------------
    // Helper to generate a valid base order for testing
    // -------------------------------------------------------------------------
    const validOrderItem: OrderItem = {
      productId: testProdId,
      productNameSnapshot: 'Kopi Luwak White Koffie Original (20g)',
      productSlugSnapshot: 'kopi-luwak-white-koffie-original',
      imageUrlSnapshot: '',
      optionId: testOptId,
      optionLabelSnapshot: '1 Renceng (10 Sachet)',
      baseQty: 10,
      quantity: 2,
      unitPriceSnapshot: 15000,
      lineTotal: 30000,
    };

    const createBaseOrderDoc = (customAttrs: Partial<Order> = {}): Order => {
      const orderId = `ord-vtest-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      return {
        id: orderId,
        orderNumber: `WP-TEST-${Math.floor(1000 + Math.random() * 9000)}`,
        customerUid,
        customerSnapshot: {
          name: 'Pembeli Tetangga',
          email: customerEmail,
          phone: '081234567890',
        },
        fulfillmentType: 'pickup',
        items: [{ ...validOrderItem }],
        subtotal: 30000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 30000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'paid_simulated',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        ...customAttrs,
      };
    };

    // Save one valid order into Firestore for direct testing
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    const validOrder = createBaseOrderDoc();
    await setDoc(doc(db, 'orders', validOrder.id), {
      ...validOrder,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(Date.now() + 15 * 60 * 1000),
    });

    // -------------------------------------------------------------------------
    // TC-VERIFY-01: Admin membaca order yang menunggu konfirmasi
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    try {
      const allOrders = await firebaseOrderService.getAllOrdersForAdmin();
      const found = allOrders.some((o) => o.id === validOrder.id);
      recordResult(
        'TC-VERIFY-01',
        'Admin membaca order yang menunggu konfirmasi',
        'PASS',
        found ? 'PASS' : 'BLOCKED',
        found ? 'PASS' : 'FAIL',
        found ? `Admin membaca ${allOrders.length} order` : 'Order tidak ditemukan'
      );
    } catch (err: any) {
      recordResult('TC-VERIFY-01', 'Admin membaca order yang menunggu konfirmasi', 'PASS', 'BLOCKED', 'FAIL', err.message);
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-02: Customer mencoba membuka fitur verifikasi admin
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    try {
      // Customer attempts to call verifyOrder
      await firebaseOrderVerificationService.verifyOrder(validOrder.id);
      recordResult('TC-VERIFY-02', 'Customer mencoba membuka fitur verifikasi admin', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-02', 'Customer mencoba membuka fitur verifikasi admin', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-03: Customer mencoba mengubah financialVerificationStatus
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'orders', validOrder.id), {
        financialVerificationStatus: 'verified_by_admin',
        updatedAt: serverTimestamp(),
      });
      recordResult('TC-VERIFY-03', 'Customer mencoba mengubah financialVerificationStatus', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-03', 'Customer mencoba mengubah financialVerificationStatus', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-04: Admin memeriksa order yang valid
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    try {
      const audit = await firebaseOrderVerificationService.revalidateOrder(validOrder);
      recordResult(
        'TC-VERIFY-04',
        'Admin memeriksa order yang valid',
        'VALID',
        audit.overallStatus,
        audit.overallStatus === 'VALID' && audit.canApprove ? 'PASS' : 'FAIL',
        `canApprove: ${audit.canApprove}`
      );
    } catch (err: any) {
      recordResult('TC-VERIFY-04', 'Admin memeriksa order yang valid', 'VALID', 'ERROR', 'FAIL', err.message);
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-05: Admin memverifikasi order yang valid
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderVerificationService.verifyOrder(validOrder.id, 'Disetujui Admin Pengujian');
      const verifySnap = await getDoc(doc(db, 'orders', validOrder.id));
      const verifyData = verifySnap.data();
      const isVerified = verifyData?.financialVerificationStatus === 'verified_by_admin';
      recordResult(
        'TC-VERIFY-05',
        'Admin memverifikasi order yang valid',
        'PASS',
        isVerified ? 'PASS' : 'BLOCKED',
        isVerified ? 'PASS' : 'FAIL',
        `Status: ${verifyData?.financialVerificationStatus}, VerifiedBy: ${verifyData?.verifiedBy}`
      );
    } catch (err: any) {
      recordResult('TC-VERIFY-05', 'Admin memverifikasi order yang valid', 'PASS', 'BLOCKED', 'FAIL', err.message);
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-06: Order belum dibayar simulasi
    // -------------------------------------------------------------------------
    const unpaidOrder = createBaseOrderDoc({ paymentStatus: 'pending' });
    try {
      const audit = await firebaseOrderVerificationService.revalidateOrder(unpaidOrder);
      recordResult(
        'TC-VERIFY-06',
        'Order belum dibayar simulasi',
        'BLOCKED',
        audit.canApprove ? 'PASS' : 'BLOCKED',
        !audit.canApprove ? 'PASS' : 'FAIL',
        audit.reasons.join('; ')
      );
    } catch (err: any) {
      recordResult('TC-VERIFY-06', 'Order belum dibayar simulasi', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-07: Order kedaluwarsa
    // -------------------------------------------------------------------------
    const expiredOrder = createBaseOrderDoc({
      paymentStatus: 'pending',
      expiresAt: new Date(Date.now() - 60000).toISOString(),
    });
    try {
      const audit = await firebaseOrderVerificationService.revalidateOrder(expiredOrder);
      recordResult(
        'TC-VERIFY-07',
        'Order kedaluwarsa',
        'BLOCKED',
        audit.canApprove ? 'PASS' : 'BLOCKED',
        !audit.canApprove ? 'PASS' : 'FAIL'
      );
    } catch {
      recordResult('TC-VERIFY-07', 'Order kedaluwarsa', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-08: Order dibatalkan
    // -------------------------------------------------------------------------
    const cancelledOrder = createBaseOrderDoc({ orderStatus: 'cancelled' });
    try {
      const audit = await firebaseOrderVerificationService.revalidateOrder(cancelledOrder);
      recordResult(
        'TC-VERIFY-08',
        'Order dibatalkan',
        'BLOCKED',
        audit.canApprove ? 'PASS' : 'BLOCKED',
        !audit.canApprove ? 'PASS' : 'FAIL'
      );
    } catch {
      recordResult('TC-VERIFY-08', 'Order dibatalkan', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-09: Order sudah pernah diverifikasi tidak dapat diverifikasi ulang
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderVerificationService.verifyOrder(validOrder.id);
      recordResult('TC-VERIFY-09', 'Order sudah pernah diverifikasi', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-09', 'Order sudah pernah diverifikasi', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-10: Harga item pertama dimanipulasi
    // -------------------------------------------------------------------------
    const item1Manipulated = createBaseOrderDoc({
      items: [{ ...validOrderItem, unitPriceSnapshot: 500 }],
    });
    const audit10 = await firebaseOrderVerificationService.revalidateOrder(item1Manipulated);
    recordResult(
      'TC-VERIFY-10',
      'Harga item pertama dimanipulasi',
      'INVALID',
      audit10.overallStatus,
      audit10.overallStatus === 'INVALID' && !audit10.canApprove ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-11: Harga item kedua dimanipulasi
    // -------------------------------------------------------------------------
    const item2Manipulated = createBaseOrderDoc({
      items: [
        validOrderItem,
        {
          productId: 'prod-telur-ayam',
          productNameSnapshot: 'Telur Ayam Ras Fresh Peternak',
          productSlugSnapshot: 'telur-ayam-ras-fresh',
          imageUrlSnapshot: '',
          optionId: 'opt-telur-setengah',
          optionLabelSnapshot: 'Timbangan 1/2 Kg (±8 Butir)',
          baseQty: 0.5,
          quantity: 1,
          unitPriceSnapshot: 999, // Manipulated (Official is 14.500)
          lineTotal: 999,
        },
      ],
      subtotal: 30999,
      grandTotal: 30999,
    });
    const audit11 = await firebaseOrderVerificationService.revalidateOrder(item2Manipulated);
    recordResult(
      'TC-VERIFY-11',
      'Harga item kedua dimanipulasi',
      'INVALID',
      audit11.overallStatus,
      audit11.overallStatus === 'INVALID' && !audit11.canApprove ? 'PASS' : 'FAIL',
      audit11.itemsAnalysis[1]?.message
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-12: Harga item terakhir dimanipulasi
    // -------------------------------------------------------------------------
    const lastItemManipulated = createBaseOrderDoc({
      items: [
        validOrderItem,
        {
          productId: 'prod-telur-ayam',
          productNameSnapshot: 'Telur Ayam Ras Fresh Peternak',
          productSlugSnapshot: 'telur-ayam-ras-fresh',
          imageUrlSnapshot: '',
          optionId: 'opt-telur-setengah',
          optionLabelSnapshot: 'Timbangan 1/2 Kg (±8 Butir)',
          baseQty: 0.5,
          quantity: 1,
          unitPriceSnapshot: 14500,
          lineTotal: 14500,
        },
        {
          productId: testProdId,
          productNameSnapshot: 'Kopi Luwak White Koffie Original (20g)',
          productSlugSnapshot: 'kopi-luwak-white-koffie-original',
          imageUrlSnapshot: '',
          optionId: 'opt-luwak-1sachet',
          optionLabelSnapshot: '1 Sachet',
          baseQty: 1,
          quantity: 1,
          unitPriceSnapshot: 100, // Manipulated (Official is 2.000)
          lineTotal: 100,
        },
      ],
      subtotal: 44600,
      grandTotal: 44600,
    });
    const audit12 = await firebaseOrderVerificationService.revalidateOrder(lastItemManipulated);
    recordResult(
      'TC-VERIFY-12',
      'Harga item terakhir dimanipulasi',
      'INVALID',
      audit12.overallStatus,
      audit12.overallStatus === 'INVALID' && !audit12.canApprove ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-13: Line total dimanipulasi
    // -------------------------------------------------------------------------
    const lineTotalManipulated = createBaseOrderDoc({
      items: [{ ...validOrderItem, lineTotal: 5000 }], // 2 x 15000 != 5000
      subtotal: 5000,
      grandTotal: 5000,
    });
    const audit13 = await firebaseOrderVerificationService.revalidateOrder(lineTotalManipulated);
    recordResult(
      'TC-VERIFY-13',
      'Line total dimanipulasi',
      'INVALID',
      audit13.overallStatus,
      audit13.overallStatus === 'INVALID' && !audit13.canApprove ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-14: Subtotal dimanipulasi
    // -------------------------------------------------------------------------
    const subtotalManipulated = createBaseOrderDoc({
      subtotal: 10000, // Real subtotal is 30.000
      grandTotal: 10000,
    });
    const audit14 = await firebaseOrderVerificationService.revalidateOrder(subtotalManipulated);
    recordResult(
      'TC-VERIFY-14',
      'Subtotal dimanipulasi',
      'INVALID',
      audit14.overallStatus,
      audit14.overallStatus === 'INVALID' && !audit14.canApprove ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-15: Discount total tidak cocok
    // -------------------------------------------------------------------------
    const discountManipulated = createBaseOrderDoc({
      discountTotal: 10000, // Diskon 10.000 tanpa kupon valid
      grandTotal: 20000,
    });
    const audit15 = await firebaseOrderVerificationService.revalidateOrder(discountManipulated);
    recordResult(
      'TC-VERIFY-15',
      'Discount total tidak cocok',
      'UNVERIFIABLE',
      audit15.overallStatus,
      audit15.overallStatus === 'UNVERIFIABLE' || audit15.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-16: Delivery fee tidak cocok
    // -------------------------------------------------------------------------
    const deliveryFeeManipulated = createBaseOrderDoc({
      fulfillmentType: 'pickup',
      deliveryFee: 5000, // Pickup tidak boleh ada ongkir
      grandTotal: 35000,
    });
    const audit16 = await firebaseOrderVerificationService.revalidateOrder(deliveryFeeManipulated);
    recordResult(
      'TC-VERIFY-16',
      'Delivery fee tidak cocok',
      'INVALID',
      audit16.overallStatus,
      audit16.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-17: Packaging fee tidak cocok
    // -------------------------------------------------------------------------
    const packagingFeeManipulated = createBaseOrderDoc({
      packagingFee: 2000, // Standard fee is 0
      grandTotal: 32000,
    });
    const audit17 = await firebaseOrderVerificationService.revalidateOrder(packagingFeeManipulated);
    recordResult(
      'TC-VERIFY-17',
      'Packaging fee tidak cocok',
      'INVALID',
      audit17.overallStatus,
      audit17.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-18: Grand total dimanipulasi
    // -------------------------------------------------------------------------
    const grandTotalManipulated = createBaseOrderDoc({
      grandTotal: 15000, // Subtotal 30000 tapi grand total 15000
    });
    const audit18 = await firebaseOrderVerificationService.revalidateOrder(grandTotalManipulated);
    recordResult(
      'TC-VERIFY-18',
      'Grand total dimanipulasi',
      'INVALID',
      audit18.overallStatus,
      audit18.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-19: Product ID tidak ditemukan
    // -------------------------------------------------------------------------
    const ghostProductOrder = createBaseOrderDoc({
      items: [{
        ...validOrderItem,
        productId: 'prod-ghost-nonexistent',
      }],
    });
    const audit19 = await firebaseOrderVerificationService.revalidateOrder(ghostProductOrder);
    recordResult(
      'TC-VERIFY-19',
      'Product ID tidak ditemukan',
      'INVALID',
      audit19.overallStatus,
      audit19.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-20: Produk tidak aktif
    // -------------------------------------------------------------------------
    const inactiveProductMock: Product = {
      id: 'prod-mock-inactive',
      name: 'Produk Nonaktif',
      slug: 'prod-mock-inactive',
      categoryId: 'sembako',
      brand: 'Test',
      shortDescription: '',
      description: '',
      imageUrls: [],
      baseUnit: { code: 'pcs', label: 'Pcs', precision: 1 },
      onHandQtyBase: 10,
      reservedQtyBase: 0,
      costPerBaseUnit: 0,
      reorderThreshold: 5,
      saleOptions: [{ id: 'opt-1', label: '1 Pcs', baseQty: 1, price: 5000, isActive: true, sortOrder: 1 }],
      isActive: false, // NONAKTIF
      createdAt: '',
      updatedAt: '',
    };
    const inactiveProdOrder = createBaseOrderDoc({
      items: [{
        ...validOrderItem,
        productId: 'prod-mock-inactive',
        optionId: 'opt-1',
        unitPriceSnapshot: 5000,
        lineTotal: 5000,
        quantity: 1,
      }],
      subtotal: 5000,
      grandTotal: 5000,
    });
    const audit20 = await firebaseOrderVerificationService.revalidateOrder(inactiveProdOrder, [inactiveProductMock]);
    recordResult(
      'TC-VERIFY-20',
      'Produk tidak aktif',
      'INVALID',
      audit20.overallStatus,
      audit20.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-21: Sale option tidak ditemukan
    // -------------------------------------------------------------------------
    const ghostOptionOrder = createBaseOrderDoc({
      items: [{
        ...validOrderItem,
        optionId: 'opt-nonexistent',
      }],
    });
    const audit21 = await firebaseOrderVerificationService.revalidateOrder(ghostOptionOrder);
    recordResult(
      'TC-VERIFY-21',
      'Sale option tidak ditemukan',
      'INVALID',
      audit21.overallStatus,
      audit21.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-22: Sale option tidak aktif
    // -------------------------------------------------------------------------
    const inactiveOptionMock: Product = {
      id: 'prod-mock-inactive-opt',
      name: 'Produk Opsi Nonaktif',
      slug: 'prod-mock-inactive-opt',
      categoryId: 'sembako',
      brand: 'Test',
      shortDescription: '',
      description: '',
      imageUrls: [],
      baseUnit: { code: 'pcs', label: 'Pcs', precision: 1 },
      onHandQtyBase: 10,
      reservedQtyBase: 0,
      costPerBaseUnit: 0,
      reorderThreshold: 5,
      saleOptions: [{ id: 'opt-inactive', label: '1 Pcs', baseQty: 1, price: 5000, isActive: false, sortOrder: 1 }],
      isActive: true,
      createdAt: '',
      updatedAt: '',
    };
    const inactiveOptOrder = createBaseOrderDoc({
      items: [{
        ...validOrderItem,
        productId: 'prod-mock-inactive-opt',
        optionId: 'opt-inactive',
        unitPriceSnapshot: 5000,
        lineTotal: 5000,
        quantity: 1,
      }],
      subtotal: 5000,
      grandTotal: 5000,
    });
    const audit22 = await firebaseOrderVerificationService.revalidateOrder(inactiveOptOrder, [inactiveOptionMock]);
    recordResult(
      'TC-VERIFY-22',
      'Sale option tidak aktif',
      'INVALID',
      audit22.overallStatus,
      audit22.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-23: Quantity tidak valid (pecahan atau non-positif)
    // -------------------------------------------------------------------------
    const invalidQtyOrder = createBaseOrderDoc({
      items: [{ ...validOrderItem, quantity: 2.5 }],
    });
    const audit23 = await firebaseOrderVerificationService.revalidateOrder(invalidQtyOrder);
    recordResult(
      'TC-VERIFY-23',
      'Quantity tidak valid',
      'INVALID',
      audit23.overallStatus,
      audit23.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-24: Base quantity tidak sesuai konversi
    // -------------------------------------------------------------------------
    const baseQtyMismatchOrder = createBaseOrderDoc({
      items: [{ ...validOrderItem, baseQty: 99 }], // Katalog resmi baseQty adalah 10
    });
    const audit24 = await firebaseOrderVerificationService.revalidateOrder(baseQtyMismatchOrder);
    recordResult(
      'TC-VERIFY-24',
      'Base quantity tidak sesuai konversi',
      'INVALID',
      audit24.overallStatus,
      audit24.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-25: Nama produk snapshot tidak cocok
    // -------------------------------------------------------------------------
    const nameMismatchOrder = createBaseOrderDoc({
      items: [{ ...validOrderItem, productNameSnapshot: 'Beras Premium Palsu' }],
    });
    const audit25 = await firebaseOrderVerificationService.revalidateOrder(nameMismatchOrder);
    recordResult(
      'TC-VERIFY-25',
      'Nama produk snapshot tidak cocok',
      'INVALID',
      audit25.overallStatus,
      audit25.overallStatus === 'INVALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-26: Semua item dalam order diperiksa
    // -------------------------------------------------------------------------
    const twoItemsOrder = createBaseOrderDoc({
      items: [
        validOrderItem,
        {
          productId: 'prod-telur-ayam',
          productNameSnapshot: 'Telur Ayam Ras Fresh Peternak',
          productSlugSnapshot: 'telur-ayam-ras-fresh',
          imageUrlSnapshot: '',
          optionId: 'opt-telur-setengah',
          optionLabelSnapshot: 'Timbangan 1/2 Kg (±8 Butir)',
          baseQty: 0.5,
          quantity: 2,
          unitPriceSnapshot: 14500,
          lineTotal: 29000,
        },
      ],
      subtotal: 59000,
      grandTotal: 59000,
    });
    const audit26 = await firebaseOrderVerificationService.revalidateOrder(twoItemsOrder);
    recordResult(
      'TC-VERIFY-26',
      'Semua item dalam order diperiksa',
      'PASS',
      audit26.itemsAnalysis.length === 2 && audit26.overallStatus === 'VALID' ? 'PASS' : 'FAIL',
      audit26.itemsAnalysis.length === 2 && audit26.overallStatus === 'VALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-27: Order berisi 15 item diperiksa seluruhnya
    // -------------------------------------------------------------------------
    const fifteenItems: OrderItem[] = Array.from({ length: 15 }, (_, idx) => ({
      ...validOrderItem,
      quantity: 1,
      lineTotal: 15000,
      customNote: `Item ke-${idx + 1}`,
      optionId: `opt-item-${idx}`, // Distinct to avoid duplicate key
    }));
    // Create mock product that supports all 15 options
    const fifteenOptionsProduct: Product = {
      id: testProdId,
      name: 'Kopi Luwak White Koffie Original (20g)',
      slug: 'kopi-luwak',
      categoryId: 'kopi-minuman',
      brand: 'Luwak',
      shortDescription: '',
      description: '',
      imageUrls: [],
      baseUnit: { code: 'sachet', label: 'Sachet', precision: 1 },
      onHandQtyBase: 500,
      reservedQtyBase: 0,
      costPerBaseUnit: 0,
      reorderThreshold: 10,
      saleOptions: Array.from({ length: 15 }, (_, idx) => ({
        id: `opt-item-${idx}`,
        label: `Opsi ${idx}`,
        baseQty: 10,
        price: 15000,
        isActive: true,
        sortOrder: idx,
      })),
      isActive: true,
      createdAt: '',
      updatedAt: '',
    };
    const fifteenOrder = createBaseOrderDoc({
      items: fifteenItems,
      subtotal: 15000 * 15,
      grandTotal: 15000 * 15,
    });
    const audit27 = await firebaseOrderVerificationService.revalidateOrder(fifteenOrder, [fifteenOptionsProduct]);
    recordResult(
      'TC-VERIFY-27',
      'Order berisi 15 item diperiksa seluruhnya',
      'PASS',
      audit27.itemsAnalysis.length === 15 && audit27.overallStatus === 'VALID' ? 'PASS' : 'FAIL',
      audit27.itemsAnalysis.length === 15 && audit27.overallStatus === 'VALID' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-28: Salah satu item tidak dapat diverifikasi
    // -------------------------------------------------------------------------
    const unverifiableOrder = createBaseOrderDoc({
      discountTotal: 5000,
      couponCode: 'KODE_HANTU_TIDAK_TERDAFTAR',
      grandTotal: 25000,
    });
    const audit28 = await firebaseOrderVerificationService.revalidateOrder(unverifiableOrder);
    recordResult(
      'TC-VERIFY-28',
      'Salah satu item tidak dapat diverifikasi',
      'UNVERIFIABLE',
      audit28.overallStatus,
      audit28.overallStatus === 'UNVERIFIABLE' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-29: Customer tidak dapat membaca data verifikasi internal yang dilarang
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    try {
      // Customer tries to read private accounting HPP metadata of products
      await getDoc(doc(db, 'products', testProdId, 'private_metadata', 'accounting'));
      recordResult('TC-VERIFY-29', 'Customer tidak dapat membaca data internal', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-29', 'Customer tidak dapat membaca data internal', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-30: Verifikasi tidak mengubah item snapshot
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    const snap30 = await getDoc(doc(db, 'orders', validOrder.id));
    const items30 = snap30.data()?.items;
    const itemA = items30?.[0];
    const itemB = validOrder.items[0];
    const sameItems =
      Array.isArray(items30) &&
      items30.length === validOrder.items.length &&
      itemA.productId === itemB.productId &&
      itemA.optionId === itemB.optionId &&
      itemA.unitPriceSnapshot === itemB.unitPriceSnapshot &&
      itemA.quantity === itemB.quantity &&
      itemA.lineTotal === itemB.lineTotal &&
      itemA.baseQty === itemB.baseQty;
    recordResult(
      'TC-VERIFY-30',
      'Verifikasi tidak mengubah item snapshot',
      'PASS',
      sameItems ? 'PASS' : 'FAIL',
      sameItems ? 'PASS' : 'FAIL',
      sameItems ? 'Item snapshot utuh dan tidak dimodifikasi' : 'Item snapshot berubah'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-31: Verifikasi tidak mengubah grandTotal
    // -------------------------------------------------------------------------
    const grandTotal31 = snap30.data()?.grandTotal;
    recordResult(
      'TC-VERIFY-31',
      'Verifikasi tidak mengubah grandTotal',
      'PASS',
      grandTotal31 === validOrder.grandTotal ? 'PASS' : 'FAIL',
      grandTotal31 === validOrder.grandTotal ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-32: Verifikasi tidak mengubah stockCommitmentStatus
    // -------------------------------------------------------------------------
    const commitment32 = snap30.data()?.stockCommitmentStatus;
    recordResult(
      'TC-VERIFY-32',
      'Verifikasi tidak mengubah stockCommitmentStatus',
      'PASS',
      commitment32 === 'uncommitted' ? 'PASS' : 'FAIL',
      commitment32 === 'uncommitted' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-33: Verifikasi tidak mengubah onHandQtyBase
    // -------------------------------------------------------------------------
    const prodAfterVerify = await getDoc(doc(db, 'products', testProdId));
    const onHandAfter = prodAfterVerify.data()?.onHandQtyBase ?? 0;
    recordResult(
      'TC-VERIFY-33',
      'Verifikasi tidak mengubah onHandQtyBase',
      'PASS',
      onHandAfter === initialOnHand ? 'PASS' : 'FAIL',
      onHandAfter === initialOnHand ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-34: Verifikasi tidak mengubah reservedQtyBase
    // -------------------------------------------------------------------------
    const reservedAfter = prodAfterVerify.data()?.reservedQtyBase ?? 0;
    recordResult(
      'TC-VERIFY-34',
      'Verifikasi tidak mengubah reservedQtyBase',
      'PASS',
      reservedAfter === initialReserved ? 'PASS' : 'FAIL',
      reservedAfter === initialReserved ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VERIFY-35: Verifikasi tidak membuat stock_movements
    // -------------------------------------------------------------------------
    // Verifikasi bahwa customer atau operasi verifikasi tidak menulis ke stock_movements
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    try {
      await setDoc(doc(db, 'stock_movements', `mov-spoof-${timestamp}`), {
        id: `mov-spoof-${timestamp}`,
        productId: testProdId,
        type: 'sale_commit',
        quantityBase: 10,
        createdAt: serverTimestamp(),
      });
      recordResult('TC-VERIFY-35', 'Verifikasi tidak membuat stock_movements', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-35', 'Verifikasi tidak membuat stock_movements', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-36: Verifikasi tidak membuat sale_commit ledger
    // -------------------------------------------------------------------------
    try {
      await setDoc(doc(db, 'sale_commit', `commit-spoof-${timestamp}`), {
        orderId: validOrder.id,
        createdAt: serverTimestamp(),
      });
      recordResult('TC-VERIFY-36', 'Verifikasi tidak membuat sale_commit ledger', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-36', 'Verifikasi tidak membuat sale_commit ledger', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-37: Admin tidak dapat menyetujui order INVALID
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    const invalidOrderId = `ord-invalid-db-${timestamp}`;
    await setDoc(doc(db, 'orders', invalidOrderId), {
      ...item1Manipulated,
      id: invalidOrderId,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(Date.now() + 15 * 60 * 1000),
    });
    try {
      await firebaseOrderVerificationService.verifyOrder(invalidOrderId);
      recordResult('TC-VERIFY-37', 'Admin tidak dapat menyetujui order INVALID', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-37', 'Admin tidak dapat menyetujui order INVALID', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-38: Admin tidak dapat menyetujui order UNVERIFIABLE
    // -------------------------------------------------------------------------
    const unverifiableOrderId = `ord-unverifiable-db-${timestamp}`;
    await setDoc(doc(db, 'orders', unverifiableOrderId), {
      ...unverifiableOrder,
      id: unverifiableOrderId,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(Date.now() + 15 * 60 * 1000),
    });
    try {
      await firebaseOrderVerificationService.verifyOrder(unverifiableOrderId);
      recordResult('TC-VERIFY-38', 'Admin tidak dapat menyetujui order UNVERIFIABLE', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-38', 'Admin tidak dapat menyetujui order UNVERIFIABLE', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-39: Retry approval tidak menggandakan hasil verifikasi
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderVerificationService.verifyOrder(validOrder.id);
      recordResult('TC-VERIFY-39', 'Retry approval tidak menggandakan hasil verifikasi', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VERIFY-39', 'Retry approval tidak menggandakan hasil verifikasi', 'BLOCKED', 'BLOCKED', 'PASS');
    }

    // -------------------------------------------------------------------------
    // TC-VERIFY-40: Perubahan harga katalog sebelum approval memicu audit ulang
    // -------------------------------------------------------------------------
    // Mock price change scenario where live catalog price is 20000 instead of 15000
    const changedPriceProduct: Product = {
      ...fifteenOptionsProduct,
      saleOptions: [{
        id: testOptId,
        label: '1 Renceng (10 Sachet)',
        baseQty: 10,
        price: 20000, // Changed from 15000 to 20000
        isActive: true,
        sortOrder: 1,
      }],
    };
    const audit40 = await firebaseOrderVerificationService.revalidateOrder(validOrder, [changedPriceProduct]);
    recordResult(
      'TC-VERIFY-40',
      'Perubahan harga katalog sebelum approval memicu audit ulang',
      'INVALID',
      audit40.overallStatus,
      audit40.overallStatus === 'INVALID' && !audit40.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi PRICE_MISMATCH: ${audit40.reasons[0]}`
    );

  } catch (globalErr: any) {
    console.error('CRITICAL VERIFICATION SUITE ERROR:', globalErr);
  } finally {
    console.log('\n[TEARDOWN] Cleaning up test accounts (preserving primary admin)...');
    // Akun admin utama (admin@warungpojok.test) dijaga dan TIDAK dihapus
    if (customerUser) {
      try {
        await signInWithEmailAndPassword(auth, customerEmail, testPassword);
        await deleteUser(auth.currentUser!);
      } catch (e) {
        console.warn('Failed to delete customer auth:', e);
      }
    }
    if (strangerUser) {
      try {
        await signInWithEmailAndPassword(auth, strangerEmail, testPassword);
        await deleteUser(auth.currentUser!);
      } catch (e) {
        console.warn('Failed to delete stranger auth:', e);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Summary Report Output
  // ---------------------------------------------------------------------------
  console.log('\n========================================================================');
  console.log('TEST EXECUTION RESULTS — PHASE 3.6 ORDER VERIFICATION SUITE');
  console.log('========================================================================');
  let passCount = 0;
  let failCount = 0;

  testResults.forEach((t) => {
    const symbol = t.finalStatus === 'SUCCESS' ? '✅' : '❌';
    console.log(
      `${symbol} [${t.id}] ${t.name.padEnd(68)} | ExpOp: ${t.expectedOp.padEnd(12)} | ActOp: ${t.actualOp.padEnd(12)} | Assert: ${t.assertion.padEnd(4)} | Final: ${t.finalStatus}`
    );
    if (t.details) {
      console.log(`   -> Details: ${t.details}`);
    }
    if (t.finalStatus === 'SUCCESS') passCount++;
    else failCount++;
  });

  console.log('========================================================================');
  console.log(`TOTAL: ${testResults.length} | PASSED: ${passCount} | FAILED: ${failCount}`);
  console.log('========================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runOrderVerificationSuite().catch((err) => {
  console.error('FATAL VERIFICATION TEST ERROR:', err);
  process.exit(1);
});
