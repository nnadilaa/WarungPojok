import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ToastProvider } from './contexts/ToastContext';

// Protected Route Guard
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Layouts
import { StoreLayout } from './components/layout/StoreLayout';
import { AdminLayout } from './pages/Admin/AdminLayout';

// Storefront Pages
import { HomePage } from './pages/Home';
import { ProductsPage } from './pages/Products';
import { ProductDetailPage } from './pages/ProductDetail';
import { PromotionsPage } from './pages/Promotions';
import { CartPage } from './pages/Cart';
import { CheckoutPage } from './pages/Checkout';
import { PaymentPage } from './pages/Payment';
import { OrdersPage } from './pages/Orders';
import { AboutPage } from './pages/About';
import { ContactPage } from './pages/Contact';
import { AuthPage } from './pages/Auth';
import { NotificationsPage } from './pages/Notifications';
import { ProfilePage } from './pages/Profile';
import { SavedAddressesPage } from './pages/Addresses';
import { ReviewPage } from './pages/Review';
import { OrderTrackingPage } from './pages/OrderTracking';
import { FavoritesPage } from './pages/Favorites';

// Admin Pages
import { AdminDashboard } from './pages/Admin/Dashboard';
import { AdminProducts } from './pages/Admin/Products';
import { AdminProductFormPage } from './pages/Admin/ProductFormPage';
import { AdminInventory } from './pages/Admin/Inventory';
import { AdminOrders } from './pages/Admin/Orders';
import { AdminExpenses } from './pages/Admin/Expenses';
import { AdminReports } from './pages/Admin/Reports';
import { AdminPriceHistory } from './pages/Admin/PriceHistory';
import { AdminSettings } from './pages/Admin/Settings';
import { AdminCustomers } from './pages/Admin/Customers';
import { AdminHelp } from './pages/Admin/Help';


export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                
                {/* Storefront Layout */}
                <Route path="/" element={<StoreLayout />}>
                  {/* Public Storefront Routes */}
                  <Route index element={<HomePage />} />
                  <Route path="produk" element={<ProductsPage />} />
                  <Route path="kategori/:slug" element={<ProductsPage />} />
                  <Route path="produk/:slug" element={<ProductDetailPage />} />
                  <Route path="promo" element={<PromotionsPage />} />
                  <Route path="keranjang" element={<CartPage />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="pembayaran/:orderId" element={<PaymentPage />} />
                  <Route path="pesanan/:orderId" element={<PaymentPage />} />
                  <Route path="pesanan/:orderId/lacak" element={<OrderTrackingPage />} />
                  <Route path="notifikasi" element={<NotificationsPage />} />
                  <Route path="tentang-kami" element={<AboutPage />} />
                  <Route path="kontak" element={<Navigate to="/tentang-kami" replace />} />
                  <Route path="masuk" element={<AuthPage />} />
                  <Route path="daftar" element={<AuthPage />} />

                  {/* Private Customer Protected Routes */}
                  <Route
                    path="akun/profil"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="akun/pesanan"
                    element={
                      <ProtectedRoute>
                        <OrdersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="akun/alamat"
                    element={
                      <ProtectedRoute>
                        <SavedAddressesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="akun/favorit"
                    element={
                      <ProtectedRoute>
                        <FavoritesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="pesanan/:orderId/ulasan"
                    element={
                      <ProtectedRoute>
                        <ReviewPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Admin Portal Layout */}
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="produk" element={<AdminProducts />} />
                  <Route path="produk/tambah" element={<AdminProductFormPage />} />
                  <Route path="produk/edit/:productId" element={<AdminProductFormPage />} />
                  <Route path="kategori" element={<AdminProducts />} />
                  <Route path="persediaan" element={<AdminInventory />} />
                  <Route path="stok/masuk" element={<AdminInventory />} />
                  <Route path="stok/keluar" element={<AdminInventory />} />
                  <Route path="stok/riwayat" element={<AdminInventory />} />
                  <Route path="pesanan" element={<AdminOrders />} />
                  <Route path="pesanan/:orderId" element={<AdminOrders />} />
                  <Route path="pelanggan" element={<AdminCustomers />} />
                  <Route path="pengeluaran" element={<AdminExpenses />} />
                  <Route path="pemasukan" element={<AdminReports />} />
                  <Route path="laporan" element={<AdminReports />} />
                  <Route path="riwayat-harga" element={<AdminPriceHistory />} />
                  <Route path="pengaturan" element={<AdminSettings />} />
                  <Route path="bantuan" element={<AdminHelp />} />
                </Route>

                {/* Catch-all redirect to Home */}
                <Route path="*" element={<Navigate to="/" replace />} />

              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
