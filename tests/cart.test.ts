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
} from 'firebase/firestore';
import { auth, db } from '../src/services/firebase/config';
import { firebaseCartService, FirestoreCartDoc } from '../src/services/firebase';

interface TestRecord {
  id: string;
  name: string;
  expected: 'PASS' | 'BLOCKED';
  actual: 'PASS' | 'BLOCKED';
  status: 'SUCCESS' | 'FAILURE';
  details?: string;
}

const testResults: TestRecord[] = [];

async function runCartSecurityValidation() {
  console.log('========================================================================');
  console.log('WARUNG POJOK — PHASE 3.4 FIRESTORE CART MIGRATION & SECURITY SUITE');
  console.log('Validating TC-CART-01 through TC-CART-25');
  console.log('========================================================================\n');

  const timestamp = Date.now();
  const userAEmail = `customer.a.${timestamp}@warung.test`;
  const userBEmail = `customer.b.${timestamp}@warung.test`;
  const testPassword = 'Password123!';

  let userA: FirebaseUser | null = null;
  let userB: FirebaseUser | null = null;
  let uidA = '';
  let uidB = '';

  const testProdId = 'prod-kopi-luwak-white';
  const testOptId = 'opt-renceng10';
  const cartItemIdA = `${testProdId}_${testOptId}`;

  try {
    // -------------------------------------------------------------------------
    // Setup Test Accounts
    // -------------------------------------------------------------------------
    console.log('[SETUP] Creating User A (Cart Owner)...');
    const credA = await createUserWithEmailAndPassword(auth, userAEmail, testPassword);
    userA = credA.user;
    uidA = credA.user.uid;
    await setDoc(doc(db, 'users', uidA), {
      uid: uidA,
      email: userAEmail,
      name: 'Pelanggan A',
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
      name: 'Pelanggan B (Stranger)',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Sign back in as User A
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);
    console.log('[SETUP] Authenticated as User A (UID:', uidA, ')\n');

    // -------------------------------------------------------------------------
    // TC-CART-01: Owner can add valid item to own cart
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', cartItemIdA), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 2,
        customNote: 'Tolong packing rapi',
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-01',
        name: 'Owner can add valid item to own cart',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    } catch (err: any) {
      testResults.push({
        id: 'TC-CART-01',
        name: 'Owner can add valid item to own cart',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-02: Stranger cannot write to another user's cart
    // -------------------------------------------------------------------------
    try {
      // User A attempts to write into User B's cart
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidB, 'cart', 'malicious-item'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-02',
        name: "Stranger cannot write to another user's cart",
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
        details: 'User A successfully wrote into User B cart',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-02',
        name: "Stranger cannot write to another user's cart",
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-03: Unauthenticated user cannot write to cart
    // -------------------------------------------------------------------------
    await signOut(auth);
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'unauth-item'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-03',
        name: 'Unauthenticated user cannot write to cart',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-03',
        name: 'Unauthenticated user cannot write to cart',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // Re-authenticate as User A for schema tests
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);

    // -------------------------------------------------------------------------
    // TC-CART-04: Reject missing productId
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'missing-prod'), {
        saleOptionId: testOptId,
        quantity: 1,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-04',
        name: 'Cart item create rejects missing productId',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-04',
        name: 'Cart item create rejects missing productId',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-05: Reject missing saleOptionId
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'missing-opt'), {
        productId: testProdId,
        quantity: 1,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-05',
        name: 'Cart item create rejects missing saleOptionId',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-05',
        name: 'Cart item create rejects missing saleOptionId',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-06: Reject missing quantity
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'missing-qty'), {
        productId: testProdId,
        saleOptionId: testOptId,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-06',
        name: 'Cart item create rejects missing quantity',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-06',
        name: 'Cart item create rejects missing quantity',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-07: Reject forbidden field unitPrice / price
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'forbidden-price'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        unitPrice: 500, // malicious client-side price injection!
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-07',
        name: 'Cart item create rejects forbidden field unitPrice',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-07',
        name: 'Cart item create rejects forbidden field unitPrice',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-08: Reject forbidden field subtotal
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'forbidden-subtotal'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        subtotal: 1000,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-08',
        name: 'Cart item create rejects forbidden field subtotal',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-08',
        name: 'Cart item create rejects forbidden field subtotal',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-09: Reject forbidden field costPerBaseUnit (HPP)
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'forbidden-hpp'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        costPerBaseUnit: 3000,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-09',
        name: 'Cart item create rejects forbidden field costPerBaseUnit',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-09',
        name: 'Cart item create rejects forbidden field costPerBaseUnit',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-10: Reject forbidden field onHandQtyBase
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'forbidden-stock'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        onHandQtyBase: 50,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-10',
        name: 'Cart item create rejects forbidden field onHandQtyBase',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-10',
        name: 'Cart item create rejects forbidden field onHandQtyBase',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-11: Reject non-positive quantity (0)
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'zero-qty'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 0,
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-11',
        name: 'Cart item create rejects non-positive quantity (0)',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-11',
        name: 'Cart item create rejects non-positive quantity (0)',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-12: Reject negative quantity (-3)
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'neg-qty'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: -3,
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-12',
        name: 'Cart item create rejects negative quantity (-3)',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-12',
        name: 'Cart item create rejects negative quantity (-3)',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-13: Reject non-integer quantity (2.5)
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'float-qty'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 2.5,
        createdAt: now,
        updatedAt: now,
      } as any);
      testResults.push({
        id: 'TC-CART-13',
        name: 'Cart item create rejects non-integer quantity (2.5)',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-13',
        name: 'Cart item create rejects non-integer quantity (2.5)',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-14: Reject excessive quantity (1500 > 1000)
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'users', uidA, 'cart', 'excessive-qty'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1500,
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-14',
        name: 'Cart item create rejects excessive quantity (> 1000)',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-14',
        name: 'Cart item create rejects excessive quantity (> 1000)',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-15: Reject excessive customNote (> 200 chars)
    // -------------------------------------------------------------------------
    try {
      const now = new Date().toISOString();
      const longNote = 'A'.repeat(250);
      await setDoc(doc(db, 'users', uidA, 'cart', 'excessive-note'), {
        productId: testProdId,
        saleOptionId: testOptId,
        quantity: 1,
        customNote: longNote,
        createdAt: now,
        updatedAt: now,
      });
      testResults.push({
        id: 'TC-CART-15',
        name: 'Cart item create rejects excessive customNote (> 200 chars)',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-15',
        name: 'Cart item create rejects excessive customNote (> 200 chars)',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-16: Owner can read own cart document and collection
    // -------------------------------------------------------------------------
    try {
      const docSnap = await getDoc(doc(db, 'users', uidA, 'cart', cartItemIdA));
      const colSnap = await getDocs(collection(db, 'users', uidA, 'cart'));
      if (docSnap.exists() && colSnap.docs.length > 0) {
        testResults.push({
          id: 'TC-CART-16',
          name: 'Owner can read own cart items',
          expected: 'PASS',
          actual: 'PASS',
          status: 'SUCCESS',
        });
      } else {
        testResults.push({
          id: 'TC-CART-16',
          name: 'Owner can read own cart items',
          expected: 'PASS',
          actual: 'BLOCKED',
          status: 'FAILURE',
          details: 'Document or collection returned empty',
        });
      }
    } catch (err: any) {
      testResults.push({
        id: 'TC-CART-16',
        name: 'Owner can read own cart items',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-17: Stranger cannot read another user's cart
    // -------------------------------------------------------------------------
    // Sign in as User B
    await signInWithEmailAndPassword(auth, userBEmail, testPassword);
    try {
      await getDoc(doc(db, 'users', uidA, 'cart', cartItemIdA));
      testResults.push({
        id: 'TC-CART-17',
        name: "Stranger cannot read another user's cart",
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-17',
        name: "Stranger cannot read another user's cart",
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-18: Unauthenticated user cannot read another user's cart
    // -------------------------------------------------------------------------
    await signOut(auth);
    try {
      await getDoc(doc(db, 'users', uidA, 'cart', cartItemIdA));
      testResults.push({
        id: 'TC-CART-18',
        name: 'Unauthenticated user cannot read any cart items',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-18',
        name: 'Unauthenticated user cannot read any cart items',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // Re-authenticate as User A for update/delete tests
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);

    // -------------------------------------------------------------------------
    // TC-CART-19: Owner can update quantity on own cart item
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'users', uidA, 'cart', cartItemIdA), {
        quantity: 5,
        updatedAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-CART-19',
        name: 'Owner can update quantity of own cart item',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    } catch (err: any) {
      testResults.push({
        id: 'TC-CART-19',
        name: 'Owner can update quantity of own cart item',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-20: Owner can update customNote on own cart item
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'users', uidA, 'cart', cartItemIdA), {
        customNote: 'Catatan diperbarui: mohon bungkus ganda',
        updatedAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-CART-20',
        name: 'Owner can update customNote of own cart item',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    } catch (err: any) {
      testResults.push({
        id: 'TC-CART-20',
        name: 'Owner can update customNote of own cart item',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-21: Owner cannot modify immutable productId or saleOptionId
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'users', uidA, 'cart', cartItemIdA), {
        productId: 'prod-tampered-id',
        updatedAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-CART-21',
        name: 'Owner cannot modify immutable productId or saleOptionId',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-21',
        name: 'Owner cannot modify immutable productId or saleOptionId',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-22: Owner cannot modify immutable createdAt
    // -------------------------------------------------------------------------
    try {
      await updateDoc(doc(db, 'users', uidA, 'cart', cartItemIdA), {
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-CART-22',
        name: 'Owner cannot modify immutable createdAt',
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-22',
        name: 'Owner cannot modify immutable createdAt',
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-23: Stranger cannot update another user's cart item
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, userBEmail, testPassword);
    try {
      await updateDoc(doc(db, 'users', uidA, 'cart', cartItemIdA), {
        quantity: 99,
        updatedAt: new Date().toISOString(),
      });
      testResults.push({
        id: 'TC-CART-23',
        name: "Stranger cannot update another user's cart item",
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-23',
        name: "Stranger cannot update another user's cart item",
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-25: Stranger cannot delete another user's cart item
    // -------------------------------------------------------------------------
    try {
      await deleteDoc(doc(db, 'users', uidA, 'cart', cartItemIdA));
      testResults.push({
        id: 'TC-CART-25',
        name: "Stranger cannot delete another user's cart item",
        expected: 'BLOCKED',
        actual: 'PASS',
        status: 'FAILURE',
      });
    } catch {
      testResults.push({
        id: 'TC-CART-25',
        name: "Stranger cannot delete another user's cart item",
        expected: 'BLOCKED',
        actual: 'BLOCKED',
        status: 'SUCCESS',
      });
    }

    // -------------------------------------------------------------------------
    // TC-CART-24: Owner can delete own cart item
    // -------------------------------------------------------------------------
    await signInWithEmailAndPassword(auth, userAEmail, testPassword);
    try {
      await deleteDoc(doc(db, 'users', uidA, 'cart', cartItemIdA));
      testResults.push({
        id: 'TC-CART-24',
        name: 'Owner can delete own cart item',
        expected: 'PASS',
        actual: 'PASS',
        status: 'SUCCESS',
      });
    } catch (err: any) {
      testResults.push({
        id: 'TC-CART-24',
        name: 'Owner can delete own cart item',
        expected: 'PASS',
        actual: 'BLOCKED',
        status: 'FAILURE',
        details: err.message,
      });
    }

  } catch (globalErr: any) {
    console.error('CRITICAL SUITE ERROR:', globalErr);
  } finally {
    // -------------------------------------------------------------------------
    // Cleanup Test Users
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
  console.log('TEST EXECUTION RESULTS');
  console.log('========================================================================');
  let passCount = 0;
  let failCount = 0;

  testResults.forEach((t) => {
    const symbol = t.status === 'SUCCESS' ? '✅' : '❌';
    console.log(
      `${symbol} [${t.id}] ${t.name.padEnd(60)} | Exp: ${t.expected.padEnd(7)} | Act: ${t.actual.padEnd(7)} | ${t.status}`
    );
    if (t.details) {
      console.log(`   -> Details: ${t.details}`);
    }
    if (t.status === 'SUCCESS') passCount++;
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

runCartSecurityValidation().catch((err) => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
