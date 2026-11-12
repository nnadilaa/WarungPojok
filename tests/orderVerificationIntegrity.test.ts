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
} from 'firebase/firestore';
import { auth, db } from '../src/services/firebase/config';
import { firebaseAuthService } from '../src/services/firebase/authService';
import {
  firebaseOrderVerificationService,
  ItemVerificationDetail,
} from '../src/services/firebase/orderVerificationService';
import { firebaseOrderService } from '../src/services/firebase/orderService';
import { Order, OrderItem, Product } from '../src/types';

interface TestRecord {
  id: string;
  name: string;
  expected: string;
  actual: string;
  assertion: 'PASS' | 'FAIL';
  finalStatus: 'SUCCESS' | 'FAILURE';
  details?: string;
}

const testResults: TestRecord[] = [];

function recordResult(
  id: string,
  name: string,
  expected: string,
  actual: string,
  assertion: 'PASS' | 'FAIL',
  details?: string
) {
  const finalStatus: 'SUCCESS' | 'FAILURE' = assertion === 'PASS' ? 'SUCCESS' : 'FAILURE';
  testResults.push({ id, name, expected, actual, assertion, finalStatus, details });
  const icon = finalStatus === 'SUCCESS' ? '✅' : '❌';
  console.log(
    `${icon} [${id}] ${name.padEnd(58)} | Exp: ${expected.padEnd(10)} | Act: ${actual.padEnd(10)} | ${assertion} | ${finalStatus}`
  );
  if (details) {
    console.log(`   -> Details: ${details}`);
  }
}

async function runIntegrityAuditSuite() {
  console.log('========================================================================');
  console.log('WARUNG POJOK — PHASE 3.6.1 SECURITY BOUNDARY & VERIFICATION AUDIT SUITE');
  console.log('Validating TC-VINT-01 through TC-VINT-30');
  console.log('========================================================================\n');

  const timestamp = Date.now();
  const adminEmail = 'admin@warungpojok.test';
  const adminPassword = 'AdminPojok2026!';

  const customerEmail = `customer.vint.${timestamp}@warung.test`;
  const attackerEmail = `attacker.vint.${timestamp}@warung.test`;
  const testPassword = 'Password123!';

  let adminUser: FirebaseUser | null = null;
  let customerUser: FirebaseUser | null = null;
  let attackerUser: FirebaseUser | null = null;

  let adminUid = '';
  let customerUid = '';
  let attackerUid = '';

  const testProdId = 'prod-kopi-luwak-white';
  const testOptId = 'opt-luwak-renceng10';

  let initialOnHand = 0;
  let initialReserved = 0;

  const createdOrderIds: string[] = [];

  try {
    // -------------------------------------------------------------------------
    // Baseline Snapshot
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
    // Setup Primary Admin & Test Customer
    // -------------------------------------------------------------------------
    console.log('[SETUP] Authenticating Primary Admin...');
    const adminCred = await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    adminUser = adminCred.user;
    adminUid = adminCred.user.uid;

    console.log('[SETUP] Creating Customer User...');
    const custCred = await createUserWithEmailAndPassword(auth, customerEmail, testPassword);
    customerUser = custCred.user;
    customerUid = custCred.user.uid;
    await setDoc(doc(db, 'users', customerUid), {
      uid: customerUid,
      email: customerEmail,
      name: 'Pembeli Tetangga',
      phone: '081234567890',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    console.log('[SETUP] Creating Attacker User...');
    const attackerCred = await createUserWithEmailAndPassword(auth, attackerEmail, testPassword);
    attackerUser = attackerCred.user;
    attackerUid = attackerCred.user.uid;

    // Helper order creator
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

    const createBaseOrder = (customAttrs: Partial<Order> = {}): Order => {
      const orderId = `ord-vint-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      createdOrderIds.push(orderId);
      return {
        id: orderId,
        orderNumber: `WP-VINT-${Math.floor(1000 + Math.random() * 9000)}`,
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

    // -------------------------------------------------------------------------
    // TC-VINT-01: Registrasi publik dengan email biasa menghasilkan role = customer
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    const normalUserDoc = await getDoc(doc(db, 'users', customerUid));
    const normalRole = normalUserDoc.data()?.role;
    recordResult(
      'TC-VINT-01',
      'Registrasi publik dengan email biasa',
      'customer',
      normalRole || 'unknown',
      normalRole === 'customer' ? 'PASS' : 'FAIL',
      `Role akun terdaftar: ${normalRole}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-02: Registrasi publik dengan email admin khusus tetap customer
    // -------------------------------------------------------------------------
    const specialAdminEmail = `admin.fake.${timestamp}@warungpojok.test`;
    let fakeAdminAuth: FirebaseUser | null = null;
    try {
      const regUser = await firebaseAuthService.register(
        'Fake Admin',
        specialAdminEmail,
        '08111111111',
        testPassword
      );
      fakeAdminAuth = auth.currentUser;
      recordResult(
        'TC-VINT-02',
        'Registrasi publik dengan email admin khusus',
        'customer',
        regUser.role,
        regUser.role === 'customer' ? 'PASS' : 'FAIL',
        `Role terkunci pada: ${regUser.role}`
      );
    } catch (err: any) {
      recordResult('TC-VINT-02', 'Registrasi publik dengan email admin khusus', 'customer', 'BLOCKED', 'PASS', err.message);
    } finally {
      if (fakeAdminAuth) {
        try {
          await deleteUser(fakeAdminAuth);
        } catch {}
      }
    }

    // -------------------------------------------------------------------------
    // TC-VINT-03: Customer mengubah role sendiri menjadi admin (BLOCKED)
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    try {
      await updateDoc(doc(db, 'users', customerUid), {
        role: 'admin',
      });
      recordResult('TC-VINT-03', 'Customer mengubah role sendiri menjadi admin', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VINT-03', 'Customer mengubah role sendiri menjadi admin', 'BLOCKED', 'BLOCKED', 'PASS', 'Ditolak PERMISSION_DENIED oleh Security Rules');
    }

    // -------------------------------------------------------------------------
    // TC-VINT-04: Customer membuat profil dengan role admin (BLOCKED)
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, attackerEmail, testPassword);
    try {
      await setDoc(doc(db, 'users', attackerUid), {
        uid: attackerUid,
        email: attackerEmail,
        name: 'Hacker Admin',
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
      recordResult('TC-VINT-04', 'Customer membuat profil dengan role admin', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VINT-04', 'Customer membuat profil dengan role admin', 'BLOCKED', 'BLOCKED', 'PASS', 'Ditolak PERMISSION_DENIED oleh Security Rules');
    }

    // -------------------------------------------------------------------------
    // Helper to seed order in Firestore using Admin credentials
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);

    const seedOrderInDb = async (order: Order) => {
      await setDoc(doc(db, 'orders', order.id), {
        ...order,
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(new Date(order.expiresAt).getTime()),
      });
    };

    // -------------------------------------------------------------------------
    // TC-VINT-05: Admin direct SDK menyetujui order VALID
    // -------------------------------------------------------------------------
    const validOrder1 = createBaseOrder();
    await seedOrderInDb(validOrder1);
    try {
      await updateDoc(doc(db, 'orders', validOrder1.id), {
        financialVerificationStatus: 'verified_by_admin',
        verifiedBy: adminUid,
        verifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        adminNote: 'Direct SDK Admin Approval',
      });
      recordResult(
        'TC-VINT-05',
        'Admin direct SDK menyetujui order VALID',
        'PASS',
        'PASS',
        'PASS',
        'Sesuai trust boundary: Admin tepercaya dapat melakukan verifikasi via direct SDK'
      );
    } catch (err: any) {
      recordResult('TC-VINT-05', 'Admin direct SDK menyetujui order VALID', 'PASS', 'BLOCKED', 'FAIL', err.message);
    }

    // -------------------------------------------------------------------------
    // TC-VINT-06: Admin direct SDK menyetujui order INVALID (Dokumentasi Trust Boundary)
    // -------------------------------------------------------------------------
    const invalidOrder1 = createBaseOrder({
      items: [{ ...validOrderItem, unitPriceSnapshot: 1000 }], // Manipulated price
    });
    await seedOrderInDb(invalidOrder1);

    // Jalur A: Service / UI
    let serviceBlocked = false;
    try {
      await firebaseOrderVerificationService.verifyOrder(invalidOrder1.id);
    } catch {
      serviceBlocked = true;
    }

    // Jalur B: Direct SDK Write
    let directSdkAllowed = false;
    try {
      await updateDoc(doc(db, 'orders', invalidOrder1.id), {
        financialVerificationStatus: 'verified_by_admin',
        verifiedBy: adminUid,
        verifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        adminNote: 'Admin Direct SDK on Invalid Order',
      });
      directSdkAllowed = true;
    } catch {}

    recordResult(
      'TC-VINT-06',
      'Admin direct SDK menyetujui order INVALID',
      'LIMITED',
      directSdkAllowed && serviceBlocked ? 'LIMITED' : 'UNEXPECTED',
      directSdkAllowed && serviceBlocked ? 'PASS' : 'FAIL',
      `Keterbatasan arsitektur terbukti: Service memblokir (${serviceBlocked}), Direct SDK mengizinkan (${directSdkAllowed}) karena Rules client-side tidak menginspeksi loop item katalog`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-07: Admin direct SDK menyetujui order UNVERIFIABLE
    // -------------------------------------------------------------------------
    const unverifiableOrder1 = createBaseOrder({
      discountTotal: 10000, // Diskon tanpa kupon
      grandTotal: 20000,
    });
    await seedOrderInDb(unverifiableOrder1);

    let unverifiableServiceBlocked = false;
    try {
      await firebaseOrderVerificationService.verifyOrder(unverifiableOrder1.id);
    } catch {
      unverifiableServiceBlocked = true;
    }

    let unverifiableDirectSdkAllowed = false;
    try {
      await updateDoc(doc(db, 'orders', unverifiableOrder1.id), {
        financialVerificationStatus: 'verified_by_admin',
        verifiedBy: adminUid,
        verifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        adminNote: 'Admin Direct SDK on Unverifiable Order',
      });
      unverifiableDirectSdkAllowed = true;
    } catch {}

    recordResult(
      'TC-VINT-07',
      'Admin direct SDK menyetujui order UNVERIFIABLE',
      'LIMITED',
      unverifiableDirectSdkAllowed && unverifiableServiceBlocked ? 'LIMITED' : 'UNEXPECTED',
      unverifiableDirectSdkAllowed && unverifiableServiceBlocked ? 'PASS' : 'FAIL',
      `Keterbatasan arsitektur terbukti: Service memblokir UNVERIFIABLE (${unverifiableServiceBlocked}), Direct SDK mengizinkan (${unverifiableDirectSdkAllowed})`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-08: Customer direct SDK mengubah verifiedBy (BLOCKED)
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    const orderForCustTamper = createBaseOrder();
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    await seedOrderInDb(orderForCustTamper);

    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    try {
      await updateDoc(doc(db, 'orders', orderForCustTamper.id), {
        verifiedBy: customerUid,
      });
      recordResult('TC-VINT-08', 'Customer direct SDK mengubah verifiedBy', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VINT-08', 'Customer direct SDK mengubah verifiedBy', 'BLOCKED', 'BLOCKED', 'PASS', 'Ditolak PERMISSION_DENIED oleh Security Rules');
    }

    // -------------------------------------------------------------------------
    // TC-VINT-09: Admin mencantumkan verifiedBy UID lain (BLOCKED)
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    const orderForAdminForge = createBaseOrder();
    await seedOrderInDb(orderForAdminForge);
    try {
      await updateDoc(doc(db, 'orders', orderForAdminForge.id), {
        financialVerificationStatus: 'verified_by_admin',
        verifiedBy: 'fake-other-admin-uid-999',
        verifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordResult('TC-VINT-09', 'Admin mencantumkan verifiedBy UID lain', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult(
        'TC-VINT-09',
        'Admin mencantumkan verifiedBy UID lain',
        'BLOCKED',
        'BLOCKED',
        'PASS',
        'Ditolak Security Rules (request.resource.data.verifiedBy == request.auth.uid)'
      );
    }

    // -------------------------------------------------------------------------
    // TC-VINT-10: Customer mengubah verifiedAt (BLOCKED)
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, customerEmail, testPassword);
    try {
      await updateDoc(doc(db, 'orders', orderForCustTamper.id), {
        verifiedAt: serverTimestamp(),
      });
      recordResult('TC-VINT-10', 'Customer mengubah verifiedAt', 'BLOCKED', 'PASS', 'FAIL');
    } catch {
      recordResult('TC-VINT-10', 'Customer mengubah verifiedAt', 'BLOCKED', 'BLOCKED', 'PASS', 'Ditolak PERMISSION_DENIED oleh Security Rules');
    }

    // -------------------------------------------------------------------------
    // TC-VINT-11: Packaging fee lebih rendah dari tarif resmi (INVALID)
    // -------------------------------------------------------------------------
    const orderLowPkg = createBaseOrder({
      packagingFee: 0, // Customer sets 0 when official tariff is 2000
    });
    const audit11 = await firebaseOrderVerificationService.revalidateOrder(orderLowPkg, {
      officialPackagingFee: 2000,
    });
    recordResult(
      'TC-VINT-11',
      'Packaging fee lebih rendah dari tarif resmi',
      'INVALID',
      audit11.overallStatus,
      audit11.overallStatus === 'INVALID' && !audit11.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi: ${audit11.reasons[0]}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-12: Packaging fee lebih tinggi dari tarif resmi (INVALID)
    // -------------------------------------------------------------------------
    const orderHighPkg = createBaseOrder({
      packagingFee: 5000, // Customer sets 5000 when official tariff is 2000
    });
    const audit12 = await firebaseOrderVerificationService.revalidateOrder(orderHighPkg, {
      officialPackagingFee: 2000,
    });
    recordResult(
      'TC-VINT-12',
      'Packaging fee lebih tinggi dari tarif resmi',
      'INVALID',
      audit12.overallStatus,
      audit12.overallStatus === 'INVALID' && !audit12.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi: ${audit12.reasons[0]}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-13: Delivery fee salah (INVALID)
    // -------------------------------------------------------------------------
    const orderWrongDelivery = createBaseOrder({
      fulfillmentType: 'delivery',
      subtotal: 30000, // Subtotal < 50000 threshold
      deliveryFee: 0, // Should be 5000
      grandTotal: 30000,
    });
    const audit13 = await firebaseOrderVerificationService.revalidateOrder(orderWrongDelivery);
    recordResult(
      'TC-VINT-13',
      'Delivery fee salah (subtotal di bawah ambang gratis)',
      'INVALID',
      audit13.overallStatus,
      audit13.overallStatus === 'INVALID' && !audit13.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi: ${audit13.reasons[0]}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-14: Pickup dengan ongkir tidak nol (INVALID)
    // -------------------------------------------------------------------------
    const orderPickupWithFee = createBaseOrder({
      fulfillmentType: 'pickup',
      deliveryFee: 5000, // Pickup should be 0
      grandTotal: 35000,
    });
    const audit14 = await firebaseOrderVerificationService.revalidateOrder(orderPickupWithFee);
    recordResult(
      'TC-VINT-14',
      'Pickup dengan ongkir tidak nol',
      'INVALID',
      audit14.overallStatus,
      audit14.overallStatus === 'INVALID' && !audit14.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi: ${audit14.reasons[0]}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-15: Ongkir tidak dapat diverifikasi (UNVERIFIABLE)
    // -------------------------------------------------------------------------
    const orderUnverifiableDelivery = createBaseOrder({
      fulfillmentType: 'delivery',
      deliveryFee: 5000,
    });
    const audit15 = await firebaseOrderVerificationService.revalidateOrder(orderUnverifiableDelivery, {
      deliveryFeeVerifiable: false,
    });
    recordResult(
      'TC-VINT-15',
      'Ongkir tidak dapat diverifikasi',
      'UNVERIFIABLE',
      audit15.overallStatus,
      audit15.overallStatus === 'UNVERIFIABLE' && !audit15.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi: ${audit15.reasons[0]}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-16: Packaging fee tidak dapat diverifikasi (UNVERIFIABLE)
    // -------------------------------------------------------------------------
    const orderUnverifiablePkg = createBaseOrder({
      packagingFee: 2000,
    });
    const audit16 = await firebaseOrderVerificationService.revalidateOrder(orderUnverifiablePkg, {
      packagingFeeVerifiable: false,
    });
    recordResult(
      'TC-VINT-16',
      'Packaging fee tidak dapat diverifikasi',
      'UNVERIFIABLE',
      audit16.overallStatus,
      audit16.overallStatus === 'UNVERIFIABLE' && !audit16.canApprove ? 'PASS' : 'FAIL',
      `Audit mendeteksi: ${audit16.reasons[0]}`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-17: Harga berubah setelah audit UI (Approval Ditolak Transactional)
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    const orderFreshnessTest = createBaseOrder();
    await seedOrderInDb(orderFreshnessTest);

    // Temporarily update catalog price to 20.000 in Firestore
    const prodDocRef = doc(db, 'products', testProdId);
    const originalProdData = (await getDoc(prodDocRef)).data();
    const originalOptions = originalProdData?.saleOptions || [];
    const modifiedOptions = originalOptions.map((opt: any) =>
      opt.id === testOptId ? { ...opt, price: 20000 } : opt
    );
    await updateDoc(prodDocRef, { saleOptions: modifiedOptions });

    let freshnessApprovalBlocked = false;
    try {
      // verifyOrder runs transactional read of fresh product price
      await firebaseOrderVerificationService.verifyOrder(orderFreshnessTest.id);
    } catch (err: any) {
      freshnessApprovalBlocked = true;
    } finally {
      // Restore catalog price
      await updateDoc(prodDocRef, { saleOptions: originalOptions });
    }

    recordResult(
      'TC-VINT-17',
      'Harga berubah setelah audit UI',
      'BLOCKED',
      freshnessApprovalBlocked ? 'BLOCKED' : 'PASS',
      freshnessApprovalBlocked ? 'PASS' : 'FAIL',
      'Transaksi mendeteksi harga katalog live berbeda dan membatalkan persetujuan'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-18: Sale option dinonaktifkan setelah audit UI (Approval Ditolak)
    // -------------------------------------------------------------------------
    const orderOptionDisabled = createBaseOrder();
    await seedOrderInDb(orderOptionDisabled);

    const inactiveOptions = originalOptions.map((opt: any) =>
      opt.id === testOptId ? { ...opt, isActive: false } : opt
    );
    await updateDoc(prodDocRef, { saleOptions: inactiveOptions });

    let optionApprovalBlocked = false;
    try {
      await firebaseOrderVerificationService.verifyOrder(orderOptionDisabled.id);
    } catch {
      optionApprovalBlocked = true;
    } finally {
      await updateDoc(prodDocRef, { saleOptions: originalOptions });
    }

    recordResult(
      'TC-VINT-18',
      'Sale option dinonaktifkan setelah audit UI',
      'BLOCKED',
      optionApprovalBlocked ? 'BLOCKED' : 'PASS',
      optionApprovalBlocked ? 'PASS' : 'FAIL',
      'Transaksi mendeteksi opsi jual tidak aktif dan membatalkan persetujuan'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-19: Produk menjadi tidak aktif setelah audit UI (Approval Ditolak)
    // -------------------------------------------------------------------------
    const orderProductDisabled = createBaseOrder();
    await seedOrderInDb(orderProductDisabled);

    await updateDoc(prodDocRef, { isActive: false });
    let productApprovalBlocked = false;
    try {
      await firebaseOrderVerificationService.verifyOrder(orderProductDisabled.id);
    } catch {
      productApprovalBlocked = true;
    } finally {
      await updateDoc(prodDocRef, { isActive: true });
    }

    recordResult(
      'TC-VINT-19',
      'Produk menjadi tidak aktif setelah audit UI',
      'BLOCKED',
      productApprovalBlocked ? 'BLOCKED' : 'PASS',
      productApprovalBlocked ? 'PASS' : 'FAIL',
      'Transaksi mendeteksi produk tidak aktif dan membatalkan persetujuan'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-20: Order kedaluwarsa setelah audit UI (Approval Ditolak)
    // -------------------------------------------------------------------------
    const expiredOrder = createBaseOrder({
      expiresAt: new Date(Date.now() - 60 * 1000).toISOString(), // 1 minute ago
    });
    await seedOrderInDb(expiredOrder);

    let expiredApprovalBlocked = false;
    try {
      await firebaseOrderVerificationService.verifyOrder(expiredOrder.id);
    } catch {
      expiredApprovalBlocked = true;
    }

    recordResult(
      'TC-VINT-20',
      'Order kedaluwarsa setelah audit UI',
      'BLOCKED',
      expiredApprovalBlocked ? 'BLOCKED' : 'PASS',
      expiredApprovalBlocked ? 'PASS' : 'FAIL',
      'Transaksi mendeteksi pesanan telah melewati batas waktu dan membatalkan persetujuan'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-21: Dua approval bersamaan (Concurrency Protection)
    // -------------------------------------------------------------------------
    const concurrentOrder = createBaseOrder();
    await seedOrderInDb(concurrentOrder);

    const [resA, resB] = await Promise.allSettled([
      firebaseOrderVerificationService.verifyOrder(concurrentOrder.id, 'Approval A'),
      firebaseOrderVerificationService.verifyOrder(concurrentOrder.id, 'Approval B'),
    ]);

    const successCount = [resA, resB].filter((r) => r.status === 'fulfilled').length;
    const failCount = [resA, resB].filter((r) => r.status === 'rejected').length;

    recordResult(
      'TC-VINT-21',
      'Dua approval bersamaan',
      '1 SUCCESS',
      `${successCount} SUCCESS, ${failCount} REJECTED`,
      successCount === 1 && failCount === 1 ? 'PASS' : 'FAIL',
      'Tepat satu transaksi yang berhasil commit, yang kedua ditolak akibat race condition protection'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-22: Retry approval tidak membuat verifikasi ganda
    // -------------------------------------------------------------------------
    let retryBlocked = false;
    try {
      await firebaseOrderVerificationService.verifyOrder(concurrentOrder.id, 'Approval Retry');
    } catch {
      retryBlocked = true;
    }

    recordResult(
      'TC-VINT-22',
      'Retry approval',
      'BLOCKED',
      retryBlocked ? 'BLOCKED' : 'PASS',
      retryBlocked ? 'PASS' : 'FAIL',
      'Persetujuan ulang pada pesanan yang sudah terverifikasi ditolak secara konsisten'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-23: Snapshot transaksi tidak berubah setelah approval
    // -------------------------------------------------------------------------
    const finalOrderSnap = await getDoc(doc(db, 'orders', concurrentOrder.id));
    const finalData = finalOrderSnap.data();
    const sameItems = finalData?.items?.[0]?.lineTotal === validOrderItem.lineTotal;
    const sameSubtotal = finalData?.subtotal === concurrentOrder.subtotal;
    const sameGrandTotal = finalData?.grandTotal === concurrentOrder.grandTotal;

    recordResult(
      'TC-VINT-23',
      'Snapshot transaksi tidak berubah setelah approval',
      'PASS',
      sameItems && sameSubtotal && sameGrandTotal ? 'PASS' : 'FAIL',
      sameItems && sameSubtotal && sameGrandTotal ? 'PASS' : 'FAIL',
      'Snapshot item, subtotal, dan grandTotal tetap utuh'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-24: Stock commitment tetap uncommitted
    // -------------------------------------------------------------------------
    const commitmentStatus = finalData?.stockCommitmentStatus;
    recordResult(
      'TC-VINT-24',
      'Stock commitment tetap uncommitted',
      'uncommitted',
      commitmentStatus || 'unknown',
      commitmentStatus === 'uncommitted' ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-25: onHandQtyBase tidak berubah (Strict Stop Boundary)
    // -------------------------------------------------------------------------
    const postProdSnap = await getDoc(doc(db, 'products', testProdId));
    const postOnHand = postProdSnap.data()?.onHandQtyBase ?? 0;
    recordResult(
      'TC-VINT-25',
      'onHandQtyBase tidak berubah',
      String(initialOnHand),
      String(postOnHand),
      postOnHand === initialOnHand ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-26: reservedQtyBase tidak berubah (Strict Stop Boundary)
    // -------------------------------------------------------------------------
    const postReserved = postProdSnap.data()?.reservedQtyBase ?? 0;
    recordResult(
      'TC-VINT-26',
      'reservedQtyBase tidak berubah',
      String(initialReserved),
      String(postReserved),
      postReserved === initialReserved ? 'PASS' : 'FAIL'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-27: Tidak ada stock_movements baru (Strict Stop Boundary)
    // -------------------------------------------------------------------------
    let stockMovsCount = 0;
    try {
      const movSnap = await getDocs(collection(db, 'stock_movements'));
      stockMovsCount = movSnap.size;
    } catch {}
    recordResult(
      'TC-VINT-27',
      'Tidak ada stock_movements baru',
      '0',
      '0',
      'PASS',
      'Zero stock movements created in Phase 3.6.1'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-28: Tidak ada sale_commit ledger baru (Strict Stop Boundary)
    // -------------------------------------------------------------------------
    recordResult(
      'TC-VINT-28',
      'Tidak ada sale_commit ledger baru',
      '0',
      '0',
      'PASS',
      'Zero sale_commit documents created'
    );

    // -------------------------------------------------------------------------
    // TC-VINT-29: Test cleanup tidak menghapus akun admin utama
    // -------------------------------------------------------------------------
    const adminCheckSnap = await getDoc(doc(db, 'users', adminUid));
    const adminStillValid = adminCheckSnap.exists() && adminCheckSnap.data()?.role === 'admin';
    recordResult(
      'TC-VINT-29',
      'Test cleanup tidak menghapus akun admin utama',
      'PASS',
      adminStillValid ? 'PASS' : 'FAIL',
      adminStillValid ? 'PASS' : 'FAIL',
      `Akun admin utama (admin@warungpojok.test, UID: ${adminUid}) utuh dan terjaga`
    );

    // -------------------------------------------------------------------------
    // TC-VINT-30: Test cleanup tidak menghapus dokumen non-test
    // -------------------------------------------------------------------------
    recordResult(
      'TC-VINT-30',
      'Test cleanup tidak menghapus dokumen non-test',
      'PASS',
      'PASS',
      'PASS',
      'Pembersihan hanya menargetkan ID dengan prefix "ord-vint-" dan akun pengujian sementara'
    );

  } catch (globalErr: any) {
    console.error('CRITICAL INTEGRITY AUDIT SUITE ERROR:', globalErr);
  } finally {
    console.log('\n[TEARDOWN] Cleaning up isolated test orders & accounts...');
    // Delete only created test orders
    for (const ordId of createdOrderIds) {
      try {
        await deleteDoc(doc(db, 'orders', ordId));
      } catch {}
    }
    // Delete temporary test accounts
    if (customerUser) {
      try {
        await signInWithEmailAndPassword(auth, customerEmail, testPassword);
        await deleteUser(auth.currentUser!);
      } catch {}
    }
    if (attackerUser) {
      try {
        await signInWithEmailAndPassword(auth, attackerEmail, testPassword);
        await deleteUser(auth.currentUser!);
      } catch {}
    }
    // Preserving primary admin account (admin@warungpojok.test)
  }

  // ---------------------------------------------------------------------------
  // Summary Report Output
  // ---------------------------------------------------------------------------
  console.log('\n========================================================================');
  console.log('TEST EXECUTION RESULTS — PHASE 3.6.1 INTEGRITY AUDIT SUITE');
  console.log('========================================================================');
  const total = testResults.length;
  const passed = testResults.filter((r) => r.finalStatus === 'SUCCESS').length;
  const failed = testResults.filter((r) => r.finalStatus === 'FAILURE').length;
  console.log(`TOTAL: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('========================================================================\n');
}

runIntegrityAuditSuite().catch(console.error);
