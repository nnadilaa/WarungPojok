export { default as app, auth, db } from './config';
export { handleFirestoreError, OperationType, type FirestoreErrorInfo } from './errorHandler';
export { firebaseAuthService, getFriendlyAuthErrorMessage } from './authService';
export { firebaseCategoryService } from './categoryService';
export { firebaseProductService, type ProductPrivateMetadata } from './productService';
export { firebaseCartService, type FirestoreCartDoc } from './cartService';
export { firebaseOrderService, type CreateOrderInput } from './orderService';
export {
  firebaseOrderVerificationService,
  type OrderVerificationResult,
  type ItemVerificationDetail,
  type ItemVerificationStatus,
  type FinancialVerificationSummary,
} from './orderVerificationService';

