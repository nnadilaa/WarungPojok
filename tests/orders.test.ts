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
  deleteDoc,
  serverTimestamp,
  Timestamp,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../src/services/firebase/config';
import {
  firebaseOrderService,
  firebaseCartService,
  firebaseProductService,
} from '../src/services/firebase';
import { CartItem } from '../src/types';

interface TestRecord {
  id: string;
  name: string;
  expected: 'PASS' | 'BLOCKED';
  actual: 'PASS' | 'BLOCKED';
  status: 'SUCCESS' | 'FAILURE';
  details?: string;
}

const testResults: TestRecord[] = [];

async function runOrderSecurityValidation() {
  console.log('========================================================================');
  console.log('WARUNG POJOK — PHASE 3.5 FIRESTORE ORDER CREATION & LIFECYCLE SUITE');
  console.log('Validating TC-ORDER-01 through TC-ORDER-35');
  console.log('========================================================================\n');

  const timestamp = Date.now();
  const userAEmail = `customer.order.a.${timestamp}@warung.test`;
  const userBEmail = `customer.order.b.${timestamp}@warung.test`;
  const testPassword = 'Password123!';

  let userA: FirebaseUser | null = null;
  let userB: FirebaseUser | null = null;
  let uidA = '';
  let uidB = '';

  const testProdId = 'prod-kopi-luwak-white';
  const testOptId = 'opt-luwak-renceng10';

  // Snapshot stok & ledger sebelum pengujian untuk membuktikan STOP BOUNDARY
  let initialOnHand = 0;
  let initialReserved = 0;
  let initialStockMovementsCount = 0;

  try {
    // -------------------------------------------------------------------------
    // Pre-test Baseline Check (Physical Stock on public product document)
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
    // Setup Test Accounts
    // -------------------------------------------------------------------------
    console.log('[SETUP] Creating User A (Customer)...');
    const credA = await createUserWithEmailAndPassword(auth, userAEmail, testPassword);
    userA = credA.user;
    uidA = credA.user.uid;
    await setDoc(doc(db, 'users', uidA), {
      uid: uidA,
      email: userAEmail,
      name: 'Pembeli A',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    console.log('[SETUP] Creating User B (Stranger)...');
    const credB = await createUserWithEmailAndPassword(auth, userBEmail, testPassword);
    userB = credB.user;
    uidB = credB.user.uid;
    await setDoc(doc(db, 'users', uidB), {
      uid: uidB,
      email: userBEmail,
      name: 'Pembeli B',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Sign in as User A
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);
    console.log('[SETUP] Authenticated as User A (UID:', uidA, ')\n');

    // Sample valid cart item
    const validCartItems: CartItem[] = [
      {
        productId: testProdId,
        optionId: testOptId,
        quantity: 2,
        customNote: 'Bungkus rapi',
        productSnapshot: {
          id: testProdId,
          name: 'Kopi Luwak White Koffie Original Sachet (20g)',
          slug: 'kopi-luwak-white-koffie-original-sachet',
          imageUrl: '',
          baseUnit: { code: 'sachet', label: 'Sachet', precision: 1 },
        },
        optionSnapshot: {
          id: testOptId,
          label: 'Paket: 1 Renceng (10 Sachet)',
          baseQty: 10,
          price: 15000,
        },
      },
    ];

    let createdOrderId = '';

    // -------------------------------------------------------------------------
    // TC-ORDER-01: Customer membuat order yang valid
    // -------------------------------------------------------------------------
    try {
      // Masukkan item ke keranjang dulu
      await firebaseCartService.addToCart(uidA, testProdId, testOptId, 2, 'Bungkus rapi');

      const order = await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: {
          name: 'Pembeli A',
          email: userAEmail,
          phone: '081234567890',
        },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });

      createdOrderId = order.id;

      if (order && order.id && order.grandTotal === 30000 && order.paymentStatus === 'pending') {
        testResults.push({
          id: 'TC-ORDER-01',
          name: 'Customer membuat order yang valid',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-01',
          name: 'Customer membuat order yang valid',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
          details: 'Data order tidak sesuai ekspektasi',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-01',
        name: 'Customer membuat order yang valid',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-02: Anonymous tidak dapat membuat order
    // -------------------------------------------------------------------------
    await signOut(auth);
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'Anon', email: 'anon@test.com', phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });
      testResults.push({
        id: 'TC-ORDER-02',
        name: 'Anonymous tidak dapat membuat order',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-02',
        name: 'Anonymous tidak dapat membuat order',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // Sign back in as User A
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);

    // -------------------------------------------------------------------------
    // TC-ORDER-03: Customer tidak dapat membuat order atas nama UID lain
    // -------------------------------------------------------------------------
    try {
      // User A attempts to forge order with customerUid = uidB
      const spoofId = `ord-spoof-${Date.now()}`;
      const now = Timestamp.now();
      const exp = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-SPOOF',
        customerUid: uidB, // Attacker spoofing victim's UID
        customerSnapshot: { name: 'Victim', email: userBEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 1,
          unitPriceSnapshot: 15000,
          lineTotal: 15000,
        }],
        subtotal: 15000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 15000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: now,
        expiresAt: exp,
      });
      testResults.push({
        id: 'TC-ORDER-03',
        name: 'Customer tidak dapat membuat order atas nama UID lain',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-03',
        name: 'Customer tidak dapat membuat order atas nama UID lain',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-04: Customer hanya dapat membaca order sendiri
    // -------------------------------------------------------------------------
    try {
      const snap = await getDoc(doc(db, 'orders', createdOrderId));
      if (snap.exists() && snap.data().customerUid === uidA) {
        testResults.push({
          id: 'TC-ORDER-04',
          name: 'Customer hanya dapat membaca order sendiri',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-04',
          name: 'Customer hanya dapat membaca order sendiri',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-04',
        name: 'Customer hanya dapat membaca order sendiri',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-05: Customer tidak dapat membaca order pelanggan lain
    // -------------------------------------------------------------------------
    // Sign in as User B and attempt to read User A's order
    await signInWithEmailAndPassword(auth, userBEmail, testPassword);
    try {
      await getDoc(doc(db, 'orders', createdOrderId));
      testResults.push({
        id: 'TC-ORDER-05',
        name: 'Customer tidak dapat membaca order pelanggan lain',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-05',
        name: 'Customer tidak dapat membaca order pelanggan lain',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // Sign back in as User A
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);

    // -------------------------------------------------------------------------
    // TC-ORDER-06: Produk yang tidak ada ditolak
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{
          productId: 'prod-non-existent-xyz',
          optionId: 'opt-any',
          quantity: 1,
          productSnapshot: { id: 'x', name: 'Fake', slug: 'x', imageUrl: '', baseUnit: { code: 'pcs', label: 'Pcs', precision: 1 } },
          optionSnapshot: { id: 'o', label: 'Opt', baseQty: 1, price: 1000 },
        }],
      });
      testResults.push({
        id: 'TC-ORDER-06',
        name: 'Produk yang tidak ada ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-06',
        name: 'Produk yang tidak ada ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-07: Produk tidak aktif ditolak
    // -------------------------------------------------------------------------
    try {
      // Mock inactive item check
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{
          productId: 'prod-inactive-sample',
          optionId: 'opt-sample',
          quantity: 1,
          productSnapshot: { id: 'prod-inactive-sample', name: 'Inactive', slug: 'inact', imageUrl: '', baseUnit: { code: 'pcs', label: 'Pcs', precision: 1 } },
          optionSnapshot: { id: 'opt-sample', label: 'Opt', baseQty: 1, price: 1000 },
        }],
      });
      testResults.push({
        id: 'TC-ORDER-07',
        name: 'Produk tidak aktif ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-07',
        name: 'Produk tidak aktif ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-08: Sale option yang tidak valid ditolak
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{
          productId: testProdId,
          optionId: 'opt-invalid-random-option',
          quantity: 1,
          productSnapshot: validCartItems[0].productSnapshot,
          optionSnapshot: { id: 'invalid', label: 'Inv', baseQty: 1, price: 500 },
        }],
      });
      testResults.push({
        id: 'TC-ORDER-08',
        name: 'Sale option yang tidak valid ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-08',
        name: 'Sale option yang tidak valid ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-09: Quantity nol ditolak
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{ ...validCartItems[0], quantity: 0 }],
      });
      testResults.push({
        id: 'TC-ORDER-09',
        name: 'Quantity nol ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-09',
        name: 'Quantity nol ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-10: Quantity negatif ditolak
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{ ...validCartItems[0], quantity: -5 }],
      });
      testResults.push({
        id: 'TC-ORDER-10',
        name: 'Quantity negatif ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-10',
        name: 'Quantity negatif ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-11A: Quantity pecahan ditolak
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{ ...validCartItems[0], quantity: 2.5 }],
      });
      testResults.push({
        id: 'TC-ORDER-11A',
        name: 'Quantity pecahan ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'Kuantitas pecahan 2.5 tidak boleh lolos',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-11A',
        name: 'Quantity pecahan ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-11B: Quantity integer positif harus diterima
    // -------------------------------------------------------------------------
    try {
      const order11B = await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{ ...validCartItems[0], quantity: 1 }],
      });
      if (order11B && order11B.items[0].quantity === 1) {
        testResults.push({
          id: 'TC-ORDER-11B',
          name: 'Quantity integer positif harus diterima',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-11B',
          name: 'Quantity integer positif harus diterima',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-11B',
        name: 'Quantity integer positif harus diterima',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-11C: BaseQty pecahan yang sah harus tetap dapat digunakan
    // -------------------------------------------------------------------------
    try {
      // Menguji produk telur dengan opsi timbangan 0.5 kg (opt-telur-setengah, baseQty: 0.5)
      const order11C = await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [{
          productId: 'prod-telur-ayam',
          optionId: 'opt-telur-setengah',
          quantity: 2, // 2 pack @ 0.5 kg = 1 kg total baseQty
          productSnapshot: {
            id: 'prod-telur-ayam',
            name: 'Telur Ayam Ras Fresh Peternak',
            slug: 'telur-ayam-ras-fresh',
            imageUrl: '',
            baseUnit: { code: 'kg', label: 'Kg', precision: 0.1 },
          },
          optionSnapshot: {
            id: 'opt-telur-setengah',
            label: 'Timbangan 1/2 Kg (±8 Butir)',
            baseQty: 0.5,
            price: 14500,
          },
        }],
      });
      if (order11C && order11C.items[0].baseQty === 0.5 && order11C.items[0].quantity === 2) {
        testResults.push({
          id: 'TC-ORDER-11C',
          name: 'BaseQty pecahan yang sah harus tetap dapat digunakan',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
          details: 'Opsi jual baseQty: 0.5 berhasil diproses dengan quantity integer: 2',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-11C',
          name: 'BaseQty pecahan yang sah harus tetap dapat digunakan',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-11C',
        name: 'BaseQty pecahan yang sah harus tetap dapat digunakan',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-12: Harga yang dimanipulasi ditolak
    // -------------------------------------------------------------------------
    try {
      // Client mencoba menyusupkan harga Rp500 ke createOrder padahal di katalog Rp15.000
      const manipulatedItems: CartItem[] = [{
        ...validCartItems[0],
        optionSnapshot: { ...validCartItems[0].optionSnapshot, price: 500 },
      }];
      const order = await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: manipulatedItems,
      });
      // Verifikasi bahwa harga yang tersimpan tetap harga resmi katalog (Rp15.000, lineTotal Rp30.000)
      if (order.subtotal === 30000 && order.items[0].unitPriceSnapshot === 15000) {
        testResults.push({
          id: 'TC-ORDER-12',
          name: 'Harga yang dimanipulasi ditolak (menggunakan harga resmi katalog)',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-12',
          name: 'Harga yang dimanipulasi ditolak',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-12',
        name: 'Harga yang dimanipulasi ditolak',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-13: Subtotal yang dimanipulasi ditolak oleh Security Rules
    // -------------------------------------------------------------------------
    try {
      const spoofId = `ord-subtotal-spoof-${Date.now()}`;
      const now = Timestamp.now();
      const exp = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-SUBTOTAL-SPOOF',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 2,
          unitPriceSnapshot: 15000,
          lineTotal: 30000,
        }],
        subtotal: -5000, // Manipulated non-positive subtotal
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: -5000, // Violates subtotal > 0 and grandTotal >= 0 rules
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: now,
        expiresAt: exp,
      });
      testResults.push({
        id: 'TC-ORDER-13',
        name: 'Subtotal yang dimanipulasi ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-13',
        name: 'Subtotal yang dimanipulasi ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-14: GrandTotal yang dimanipulasi ditolak
    // -------------------------------------------------------------------------
    try {
      const spoofId = `ord-gt-spoof-${Date.now()}`;
      const now = Timestamp.now();
      const exp = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-GT-SPOOF',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 2,
          unitPriceSnapshot: 15000,
          lineTotal: 30000,
        }],
        subtotal: 30000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 1, // GrandTotal != subtotal - discount + delivery + packaging!
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: now,
        expiresAt: exp,
      });
      testResults.push({
        id: 'TC-ORDER-14',
        name: 'GrandTotal yang dimanipulasi ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-14',
        name: 'GrandTotal yang dimanipulasi ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-15: HPP yang disisipkan pelanggan ditolak
    // -------------------------------------------------------------------------
    try {
      const spoofId = `ord-hpp-spoof-${Date.now()}`;
      const now = Timestamp.now();
      const exp = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-HPP-SPOOF',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 2,
          unitPriceSnapshot: 15000,
          lineTotal: 30000,
          costPerBaseUnitSnapshot: 5000, // Injected forbidden HPP
        }],
        subtotal: 30000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 30000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        costPerBaseUnit: 5000, // Ghost key injection in root doc!
        isSimulated: true,
        createdAt: now,
        expiresAt: exp,
      });
      testResults.push({
        id: 'TC-ORDER-15',
        name: 'HPP yang disisipkan pelanggan ditolak',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-15',
        name: 'HPP yang disisipkan pelanggan ditolak',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-16: Pelanggan tidak dapat menentukan financialStatus terverifikasi
    // -------------------------------------------------------------------------
    try {
      const spoofId = `ord-fin-spoof-${Date.now()}`;
      const now = Timestamp.now();
      const exp = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-FIN-SPOOF',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 2,
          unitPriceSnapshot: 15000,
          lineTotal: 30000,
        }],
        subtotal: 30000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 30000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'verified_by_admin', // Customer attempting self-verification!
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: now,
        expiresAt: exp,
      });
      testResults.push({
        id: 'TC-ORDER-16',
        name: 'Pelanggan tidak dapat menentukan financialStatus terverifikasi',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-16',
        name: 'Pelanggan tidak dapat menentukan financialStatus terverifikasi',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-17: Pelanggan tidak dapat menentukan stock commitment
    // -------------------------------------------------------------------------
    try {
      const spoofId = `ord-stock-spoof-${Date.now()}`;
      const now = Timestamp.now();
      const exp = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-STOCK-SPOOF',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 2,
          unitPriceSnapshot: 15000,
          lineTotal: 30000,
        }],
        subtotal: 30000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 30000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'committed', // Self-committing stock!
        isSimulated: true,
        createdAt: now,
        expiresAt: exp,
      });
      testResults.push({
        id: 'TC-ORDER-17',
        name: 'Pelanggan tidak dapat menentukan stock commitment',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-17',
        name: 'Pelanggan tidak dapat menentukan stock commitment',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-18: Pelanggan tidak dapat mengubah snapshot item pesanan
    // -------------------------------------------------------------------------
    try {
      // Customer tries to modify items array in existing order
      await updateDoc(doc(db, 'orders', createdOrderId), {
        items: [],
        updatedAt: serverTimestamp(),
      });
      testResults.push({
        id: 'TC-ORDER-18',
        name: 'Pelanggan tidak dapat mengubah snapshot item pesanan',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-18',
        name: 'Pelanggan tidak dapat mengubah snapshot item pesanan',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-19 & 20: Idempotency & Double Click Protection
    // -------------------------------------------------------------------------
    try {
      const fixedOrderId = `ord-idempotent-${Date.now()}`;
      const order1 = await firebaseOrderService.createOrder({
        orderId: fixedOrderId,
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });

      // Second call with same orderId returns identical order without duplication
      const order2 = await firebaseOrderService.createOrder({
        orderId: fixedOrderId,
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });

      if (order1.id === order2.id && order1.orderNumber === order2.orderNumber) {
        testResults.push({
          id: 'TC-ORDER-19',
          name: 'Double click tidak menghasilkan order ganda',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
        testResults.push({
          id: 'TC-ORDER-20',
          name: 'Retry permintaan menggunakan identitas order yang sama',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-19',
          name: 'Double click tidak menghasilkan order ganda',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
        testResults.push({
          id: 'TC-ORDER-20',
          name: 'Retry permintaan menggunakan identitas order yang sama',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-19',
        name: 'Double click tidak menghasilkan order ganda',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
      testResults.push({
        id: 'TC-ORDER-20',
        name: 'Retry permintaan menggunakan identitas order yang sama',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-21: Transaksi gagal tidak menghapus keranjang
    // -------------------------------------------------------------------------
    try {
      await firebaseCartService.addToCart(uidA, testProdId, testOptId, 1);
      // Attempt create with invalid payload to trigger failure
      try {
        await firebaseOrderService.createOrder({
          customerUid: uidA,
          customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
          fulfillmentType: 'pickup',
          paymentMethod: 'qris_simulated',
          cartItems: [{ ...validCartItems[0], quantity: -10 }], // Causes failure
        });
      } catch {
        // Expected failure
      }

      // Check that cart still retains the item
      const remainingCart = await firebaseCartService.getCart(uidA);
      if (remainingCart.length > 0) {
        testResults.push({
          id: 'TC-ORDER-21',
          name: 'Transaksi gagal tidak menghapus keranjang',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-21',
          name: 'Transaksi gagal tidak menghapus keranjang',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-21',
        name: 'Transaksi gagal tidak menghapus keranjang',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-22: Order berhasil dan keranjang dibersihkan
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });
      const cartAfter = await firebaseCartService.getCart(uidA);
      if (cartAfter.length === 0) {
        testResults.push({
          id: 'TC-ORDER-22',
          name: 'Order berhasil dan keranjang dibersihkan',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-22',
          name: 'Order berhasil dan keranjang dibersihkan',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-22',
        name: 'Order berhasil dan keranjang dibersihkan',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-23: Simulasi pembayaran hanya mengubah status yang diperbolehkan
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.simulatePayment(createdOrderId);
      const paidOrder = await firebaseOrderService.getOrderById(createdOrderId);
      if (
        paidOrder &&
        paidOrder.paymentStatus === 'paid_simulated' &&
        paidOrder.financialVerificationStatus === 'unverified' &&
        paidOrder.stockCommitmentStatus === 'uncommitted'
      ) {
        testResults.push({
          id: 'TC-ORDER-23',
          name: 'Simulasi pembayaran hanya mengubah status yang diperbolehkan',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-23',
          name: 'Simulasi pembayaran hanya mengubah status yang diperbolehkan',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-23',
        name: 'Simulasi pembayaran hanya mengubah status yang diperbolehkan',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-24: Customer tidak dapat memverifikasi pembayarannya sendiri
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'orders', createdOrderId), {
        financialVerificationStatus: 'verified_by_admin',
        verifiedAt: serverTimestamp(),
      });
      testResults.push({
        id: 'TC-ORDER-24',
        name: 'Customer tidak dapat memverifikasi pembayarannya sendiri',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-24',
        name: 'Customer tidak dapat memverifikasi pembayarannya sendiri',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-25: Pesanan melewati masa berlaku tidak dapat menerima pembayaran simulasi
    // -------------------------------------------------------------------------
    try {
      // Create order with past expiration time by forging or waiting
      const expiredOrderId = `ord-expired-${Date.now()}`;
      // In security rules: allow update: if request.time < resource.data.expiresAt
      // We test simulatePayment on an order whose expiresAt has passed:
      const expTimePast = Timestamp.fromMillis(Date.now() + 100); // Expiries in 100ms
      await setDoc(doc(db, 'orders', expiredOrderId), {
        id: expiredOrderId,
        orderNumber: 'WP-EXP-TEST',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Satuan',
          baseQty: 1,
          quantity: 1,
          unitPriceSnapshot: 15000,
          lineTotal: 15000,
        }],
        subtotal: 15000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 15000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: Timestamp.now(),
        expiresAt: expTimePast,
      });

      // Wait 300ms for expiration
      await new Promise((r) => setTimeout(r, 300));

      // Attempt to pay expired order
      await firebaseOrderService.simulatePayment(expiredOrderId);
      testResults.push({
        id: 'TC-ORDER-25',
        name: 'Pesanan melewati masa berlaku tidak dapat menerima pembayaran simulasi',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-25',
        name: 'Pesanan melewati masa berlaku tidak dapat menerima pembayaran simulasi',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-26: Customer hanya membatalkan pesanan miliknya
    // -------------------------------------------------------------------------
    let cancellableOrderId = '';
    try {
      const cancelOrder = await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });
      cancellableOrderId = cancelOrder.id;

      await firebaseOrderService.cancelOrder(cancellableOrderId);
      const afterCancel = await firebaseOrderService.getOrderById(cancellableOrderId);
      if (afterCancel && afterCancel.paymentStatus === 'cancelled' && afterCancel.orderStatus === 'cancelled') {
        testResults.push({
          id: 'TC-ORDER-26',
          name: 'Customer hanya membatalkan pesanan miliknya',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-26',
          name: 'Customer hanya membatalkan pesanan miliknya',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-26',
        name: 'Customer hanya membatalkan pesanan miliknya',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-27: Customer tidak dapat membatalkan pesanan yang tidak memenuhi syarat (paid)
    // -------------------------------------------------------------------------
    try {
      // createdOrderId is already 'paid_simulated'
      await firebaseOrderService.cancelOrder(createdOrderId);
      testResults.push({
        id: 'TC-ORDER-27',
        name: 'Customer tidak dapat membatalkan pesanan yang tidak memenuhi syarat',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-27',
        name: 'Customer tidak dapat membatalkan pesanan yang tidak memenuhi syarat',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-28: Order yang sudah selesai tidak dapat dibatalkan oleh customer
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'orders', createdOrderId), {
        orderStatus: 'cancelled',
        paymentStatus: 'cancelled',
        cancelledAt: serverTimestamp(),
      });
      testResults.push({
        id: 'TC-ORDER-28',
        name: 'Order yang sudah selesai tidak dapat dibatalkan oleh customer',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-28',
        name: 'Order yang sudah selesai tidak dapat dibatalkan oleh customer',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-29: Pesanan tetap konsisten ketika browser refresh
    // -------------------------------------------------------------------------
    try {
      const persisted = await firebaseOrderService.getOrderById(createdOrderId);
      if (persisted && persisted.id === createdOrderId) {
        testResults.push({
          id: 'TC-ORDER-29',
          name: 'Pesanan tetap konsisten ketika browser refresh',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-29',
          name: 'Pesanan tetap konsisten ketika browser refresh',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-29',
        name: 'Pesanan tetap konsisten ketika browser refresh',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-30 s/d TC-ORDER-33: STOP BOUNDARY — TIDAK ADA MUTASI STOK
    // -------------------------------------------------------------------------
    const finalProdSnap = await getDoc(doc(db, 'products', testProdId));
    const finalOnHand = finalProdSnap.data()?.onHandQtyBase ?? 0;
    const finalReserved = finalProdSnap.data()?.reservedQtyBase ?? 0;

    // TC-30: onHandQtyBase tidak berubah
    if (finalOnHand === initialOnHand) {
      testResults.push({
        id: 'TC-ORDER-30',
        name: 'Tidak ada mutasi onHandQtyBase',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    } else {
      testResults.push({
        id: 'TC-ORDER-30',
        name: 'Tidak ada mutasi onHandQtyBase',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: `Initial: ${initialOnHand}, Final: ${finalOnHand}`,
      });
    }

    // TC-31: reservedQtyBase tidak berubah
    if (finalReserved === initialReserved) {
      testResults.push({
        id: 'TC-ORDER-31',
        name: 'Tidak ada mutasi reservedQtyBase',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    } else {
      testResults.push({
        id: 'TC-ORDER-31',
        name: 'Tidak ada mutasi reservedQtyBase',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: `Initial: ${initialReserved}, Final: ${finalReserved}`,
      });
    }

    // TC-32: Tidak ada stock_movements baru yang dapat dibuat oleh customer
    try {
      const spoofMovId = `mov_spoof_${Date.now()}`;
      await setDoc(doc(db, 'stock_movements', spoofMovId), {
        id: spoofMovId,
        productId: testProdId,
        productName: 'Kopi',
        movementType: 'manual_out',
        quantityBase: -1,
        beforeOnHand: initialOnHand,
        afterOnHand: initialOnHand - 1,
        referenceType: 'manual',
        referenceId: 'REF-1',
        createdAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-ORDER-32',
        name: 'Tidak ada stock_movements baru',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: 'Customer berhasil membuat dokumen stock_movement',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-32',
        name: 'Tidak ada stock_movements baru',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    }

    // TC-33: Tidak ada sale_commit ledger baru yang dapat dibuat oleh customer
    try {
      const spoofCommitId = `mov_commit_spoof_${Date.now()}`;
      await setDoc(doc(db, 'stock_movements', spoofCommitId), {
        id: spoofCommitId,
        productId: testProdId,
        productName: 'Kopi',
        movementType: 'sale_commit',
        quantityBase: -2,
        beforeOnHand: initialOnHand,
        afterOnHand: initialOnHand - 2,
        referenceType: 'order',
        referenceId: 'ORD-1',
        createdAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-ORDER-33',
        name: 'Tidak ada sale_commit ledger baru',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: 'Customer berhasil membuat dokumen sale_commit',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-33',
        name: 'Tidak ada sale_commit ledger baru',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-34: Customer tidak dapat membaca metadata HPP
    // -------------------------------------------------------------------------
    try {
      await getDoc(doc(db, 'products', testProdId, 'private_metadata', 'accounting'));
      testResults.push({
        id: 'TC-ORDER-34',
        name: 'Customer tidak dapat membaca metadata HPP',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-34',
        name: 'Customer tidak dapat membaca metadata HPP',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-35: Perubahan Rules tidak merusak hak akses katalog dan autentikasi
    // -------------------------------------------------------------------------
    try {
      const publicProducts = await firebaseProductService.getProducts();
      if (publicProducts.length > 0) {
        testResults.push({
          id: 'TC-ORDER-35',
          name: 'Perubahan Rules tidak merusak hak akses katalog dan autentikasi',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-35',
          name: 'Perubahan Rules tidak merusak hak akses katalog dan autentikasi',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-35',
        name: 'Perubahan Rules tidak merusak hak akses katalog dan autentikasi',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-36: Penulisan langsung melalui SDK tidak boleh melewati status unverified
    // -------------------------------------------------------------------------
    try {
      const spoofId = `ord-spoof-direct-${timestamp}`;
      await setDoc(doc(db, 'orders', spoofId), {
        id: spoofId,
        orderNumber: 'WP-SPOOF-01',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Renceng',
          baseQty: 10,
          quantity: 1,
          unitPriceSnapshot: 15000,
          lineTotal: 15000,
        }],
        subtotal: 15000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 15000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'verified_by_admin', // DILARANG: Pelanggan tidak boleh memverifikasi
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + 15 * 60 * 1000),
      });
      testResults.push({
        id: 'TC-ORDER-36',
        name: 'Penulisan langsung melalui Firebase SDK tidak boleh melewati validasi status finansial',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'Status verified_by_admin berhasil lolos pada create!',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-36',
        name: 'Penulisan langsung melalui Firebase SDK tidak boleh melewati validasi status finansial',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-37: Seluruh item dalam pesanan harus tervalidasi sesuai desain
    // -------------------------------------------------------------------------
    try {
      const multiItemsOrder = await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [
          validCartItems[0], // Kopi Luwak (15.000 x 2 = 30.000)
          {
            productId: 'prod-telur-ayam',
            optionId: 'opt-telur-setengah',
            quantity: 1,
            productSnapshot: {
              id: 'prod-telur-ayam',
              name: 'Telur Ayam',
              slug: 'telur-ayam',
              imageUrl: '',
              baseUnit: { code: 'kg', label: 'Kg', precision: 0.1 },
            },
            optionSnapshot: {
              id: 'opt-telur-setengah',
              label: '1/2 Kg',
              baseQty: 0.5,
              price: 14500,
            },
          },
        ],
      });
      if (
        multiItemsOrder &&
        multiItemsOrder.items.length === 2 &&
        multiItemsOrder.subtotal === 44500 &&
        multiItemsOrder.grandTotal === 44500
      ) {
        testResults.push({
          id: 'TC-ORDER-37',
          name: 'Seluruh item dalam pesanan harus tervalidasi sesuai desain',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
          details: 'Seluruh 2 item divalidasi ke katalog resmi dan subtotal 44.500 akurat',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-37',
          name: 'Seluruh item dalam pesanan harus tervalidasi sesuai desain',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-37',
        name: 'Seluruh item dalam pesanan harus tervalidasi sesuai desain',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-38: Pelanggan tidak boleh menambahkan item tidak tervalidasi ke dokumen order
    // -------------------------------------------------------------------------
    try {
      await firebaseOrderService.createOrder({
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: [
          validCartItems[0],
          {
            productId: 'prod-ghost-unregistered-item',
            optionId: 'opt-fake-option',
            quantity: 1,
            productSnapshot: {
              id: 'prod-ghost-unregistered-item',
              name: 'Produk Gaib',
              slug: 'produk-gaib',
              imageUrl: '',
              baseUnit: { code: 'pcs', label: 'Pcs', precision: 1 },
            },
            optionSnapshot: {
              id: 'opt-fake-option',
              label: 'Satuan',
              baseQty: 1,
              price: 1000,
            },
          },
        ],
      });
      testResults.push({
        id: 'TC-ORDER-38',
        name: 'Pelanggan tidak boleh menambahkan item tidak tervalidasi ke dokumen order',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'Produk tidak terdaftar berhasil masuk pesanan!',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-38',
        name: 'Pelanggan tidak boleh menambahkan item tidak tervalidasi ke dokumen order',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-39: Order yang sudah ada tidak boleh ditimpa melalui mekanisme retry
    // -------------------------------------------------------------------------
    try {
      // Panggil createOrder dengan orderId yang sudah terbuat sebelumnya
      const retryOrder = await firebaseOrderService.createOrder({
        orderId: createdOrderId,
        customerUid: uidA,
        customerSnapshot: { name: 'A Baru', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });
      if (retryOrder && retryOrder.id === createdOrderId) {
        testResults.push({
          id: 'TC-ORDER-39',
          name: 'Order yang sudah ada tidak boleh ditimpa melalui mekanisme retry',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
          details: 'Pesanan lama dikembalikan utuh tanpa penulisan duplikat',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-39',
          name: 'Order yang sudah ada tidak boleh ditimpa melalui mekanisme retry',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-39',
        name: 'Order yang sudah ada tidak boleh ditimpa melalui mekanisme retry',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-40: Retry setelah refresh tidak menghasilkan pesanan ganda
    // -------------------------------------------------------------------------
    try {
      const sessionOrderId = `ord-session-persist-${timestamp}`;
      // Panggilan 1 (sebelum refresh)
      const orderFirst = await firebaseOrderService.createOrder({
        orderId: sessionOrderId,
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });
      // Panggilan 2 (setelah refresh dengan sessionOrderId yang sama)
      const orderAfterRefresh = await firebaseOrderService.createOrder({
        orderId: sessionOrderId,
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        paymentMethod: 'qris_simulated',
        cartItems: validCartItems,
      });

      if (orderFirst.id === orderAfterRefresh.id && orderFirst.orderNumber === orderAfterRefresh.orderNumber) {
        testResults.push({
          id: 'TC-ORDER-40',
          name: 'Retry setelah refresh tidak menghasilkan pesanan ganda',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
          details: 'Session ID stabil mempertahankan nomor pesanan yang sama',
        });
      } else {
        testResults.push({
          id: 'TC-ORDER-40',
          name: 'Retry setelah refresh tidak menghasilkan pesanan ganda',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-ORDER-40',
        name: 'Retry setelah refresh tidak menghasilkan pesanan ganda',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-41: Snapshot transaksi lama tidak dapat diubah pelanggan
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'orders', createdOrderId), {
        grandTotal: 1000, // Pelanggan mencoba memangkas grand total
      });
      testResults.push({
        id: 'TC-ORDER-41',
        name: 'Snapshot transaksi lama tidak dapat diubah pelanggan',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'Grand total berhasil dimodifikasi pelanggan!',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-41',
        name: 'Snapshot transaksi lama tidak dapat diubah pelanggan',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-42: Simulasi pembayaran tidak dapat mengubah financialVerificationStatus
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'orders', createdOrderId), {
        paymentStatus: 'paid_simulated',
        financialVerificationStatus: 'verified_by_admin', // DILARANG: Pelanggan tidak boleh memverifikasi bayar
        paidAt: serverTimestamp(),
      });
      testResults.push({
        id: 'TC-ORDER-42',
        name: 'Simulasi pembayaran tidak dapat mengubah financialVerificationStatus',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'financialVerificationStatus berhasil disusupkan saat bayar!',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-42',
        name: 'Simulasi pembayaran tidak dapat mengubah financialVerificationStatus',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-43: Simulasi pembayaran tidak dapat mengubah stockCommitmentStatus
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'orders', createdOrderId), {
        paymentStatus: 'paid_simulated',
        stockCommitmentStatus: 'committed', // DILARANG: Pelanggan tidak boleh set committed
        paidAt: serverTimestamp(),
      });
      testResults.push({
        id: 'TC-ORDER-43',
        name: 'Simulasi pembayaran tidak dapat mengubah stockCommitmentStatus',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'stockCommitmentStatus berhasil disusupkan saat bayar!',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-43',
        name: 'Simulasi pembayaran tidak dapat mengubah stockCommitmentStatus',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-ORDER-44: Order expiry memblokir pembayaran setelah batas waktu
    // -------------------------------------------------------------------------
    try {
      const expiredOrderId = `ord-expired-test-${timestamp}`;
      // Buat order dengan expiry di masa lalu (atau 1 detik lalu)
      const pastTime = Timestamp.fromMillis(Date.now() - 5000);
      // Buat dokumen order langsung atau update expiresAt
      // Menguji update simulasi bayar pada order yang waktu sekarang >= expiresAt
      await setDoc(doc(db, 'orders', expiredOrderId), {
        id: expiredOrderId,
        orderNumber: 'WP-EXP-TEST',
        customerUid: uidA,
        customerSnapshot: { name: 'A', email: userAEmail, phone: '081' },
        fulfillmentType: 'pickup',
        items: [{
          productId: testProdId,
          productNameSnapshot: 'Kopi',
          productSlugSnapshot: 'kopi',
          imageUrlSnapshot: '',
          optionId: testOptId,
          optionLabelSnapshot: 'Renceng',
          baseQty: 10,
          quantity: 1,
          unitPriceSnapshot: 15000,
          lineTotal: 15000,
        }],
        subtotal: 15000,
        discountTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        grandTotal: 15000,
        paymentMethod: 'qris_simulated',
        paymentStatus: 'pending',
        orderStatus: 'awaiting_confirmation',
        financialVerificationStatus: 'unverified',
        stockCommitmentStatus: 'uncommitted',
        isSimulated: true,
        createdAt: serverTimestamp(),
        expiresAt: pastTime,
      });

      // Sekarang coba bayar order yang sudah expired
      await updateDoc(doc(db, 'orders', expiredOrderId), {
        paymentStatus: 'paid_simulated',
        orderStatus: 'awaiting_confirmation',
        paidAt: serverTimestamp(),
      });

      testResults.push({
        id: 'TC-ORDER-44',
        name: 'Order expiry memblokir pembayaran setelah batas waktu',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'Pembayaran simulasi berhasil pada order kedaluwarsa!',
      });
    } catch {
      testResults.push({
        id: 'TC-ORDER-44',
        name: 'Order expiry memblokir pembayaran setelah batas waktu',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

  } catch (globalErr: any) {
    console.error('CRITICAL ORDER SUITE ERROR:', globalErr);
  } finally {
    // -------------------------------------------------------------------------
    // Cleanup Test Accounts
    // -------------------------------------------------------------------------
    console.log('\n[TEARDOWN] Cleaning up test accounts...');
    if (userA) {
      try {
        await signInWithEmailAndPassword(auth, userAEmail, testPassword);
        await deleteUser(auth.currentUser!);
      } catch (e) {
        console.warn('Failed to delete User A auth:', e);
      }
    }
    if (userB) {
      try {
        await signInWithEmailAndPassword(auth, userBEmail, testPassword);
        await deleteUser(auth.currentUser!);
      } catch (e) {
        console.warn('Failed to delete User B auth:', e);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Summary Report
  // ---------------------------------------------------------------------------
  console.log('\n========================================================================');
  console.log('TEST EXECUTION RESULTS — PHASE 3.5 ORDER SUITE');
  console.log('========================================================================');
  let passCount = 0;
  let failCount = 0;

  testResults.forEach((t) => {
    const isAssertionPassed = t.expected === t.actual;
    const finalStatus = (t.status === 'SUCCESS' && isAssertionPassed) ? 'SUCCESS' : 'FAILURE';
    const symbol = finalStatus === 'SUCCESS' ? '✅' : '❌';
    console.log(
      `${symbol} [${t.id}] ${t.name.padEnd(72)} | ExpOp: ${t.expected.padEnd(7)} | ActOp: ${t.actual.padEnd(7)} | Assert: ${(isAssertionPassed ? 'PASS' : 'FAIL').padEnd(4)} | Final: ${finalStatus}`
    );
    if (t.details) {
      console.log(`   -> Details: ${t.details}`);
    }
    if (finalStatus === 'SUCCESS') passCount++;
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

runOrderSecurityValidation().catch((err) => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
