import { Route, Routes, Navigate } from 'react-router-dom'
import ScrollToTop from './components/common/ScrollToTop'
import ProtectedAdminRoute from './components/common/ProtectedAdminRoute'
import StoreLayout from './components/layout/StoreLayout'
import AccountLayout from './components/layout/AccountLayout'
import AdminLayout from './components/layout/admin/AdminLayout'
import HomePage from './pages/home/HomePage'
import ShopPage from './pages/shop/ShopPage'
import ProductDetailsPage from './pages/product/ProductDetailsPage'
import CategoriesPage from './pages/categories/CategoriesPage'
import CategoryPage from './pages/categories/CategoryPage'
import CartPage from './pages/cart/CartPage'
import CheckoutPage from './pages/checkout/CheckoutPage'
import OrderConfirmationPage from './pages/checkout/OrderConfirmationPage'
import AuthLayout from './pages/auth/AuthLayout'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import AccountOverviewPage from './pages/account/AccountOverviewPage'
import ProfilePage from './pages/account/ProfilePage'
import OrdersPage from './pages/account/OrdersPage'
import OrderDetailsPage from './pages/account/OrderDetailsPage'
import WishlistPage from './pages/account/WishlistPage'
import AddressesPage from './pages/account/AddressesPage'
import SettingsPage from './pages/account/SettingsPage'
import InfoPage from './pages/info/InfoPage'
import SizeGuidePage from './pages/info/SizeGuidePage'
import NotFoundPage from './pages/NotFoundPage'
import AdminDashboardPage from './pages/admin/DashboardPage'
import AdminProductsPage from './pages/admin/ProductsPage'
import AdminProductFormPage from './pages/admin/ProductFormPage'
import AdminCategoriesPage from './pages/admin/CategoriesPage'
import AdminOrdersPage from './pages/admin/OrdersPage'
import AdminOrderDetailsPage from './pages/admin/OrderDetailsPage'
import AdminCustomersPage from './pages/admin/CustomersPage'
import AdminAnalyticsPage from './pages/admin/AnalyticsPage'
import AdminAnnouncementPage from './pages/admin/AnnouncementPage'
import AdminHomepageContentPage from './pages/admin/HomepageContentPage'
import AdminSizeGuidePage from './pages/admin/SizeGuideAdminPage'

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<HomePage />} />
          <Route path="shop" element={<ShopPage />} />
          <Route path="product/:slug" element={<ProductDetailsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="categories/:slug" element={<CategoryPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="checkout/success/:orderId" element={<OrderConfirmationPage />} />

          <Route path="account" element={<AccountLayout />}>
            <Route index element={<AccountOverviewPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:orderId" element={<OrderDetailsPage />} />
            <Route path="wishlist" element={<WishlistPage />} />
            <Route path="addresses" element={<AddressesPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="login" element={<Navigate to="/auth/login" replace />} />
          <Route path="auth" element={<AuthLayout />}>
            <Route index element={<LoginPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />

          </Route>

          <Route path="info/size-guide" element={<SizeGuidePage />} />
          <Route path="info/:slug" element={<InfoPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<ProtectedAdminRoute><AdminLayout /></ProtectedAdminRoute>}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductFormPage />} />
          <Route path="products/:productId/edit" element={<AdminProductFormPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:orderId" element={<AdminOrderDetailsPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="announcement" element={<AdminAnnouncementPage />} />
          <Route path="homepage" element={<AdminHomepageContentPage />} />
          <Route path="size-guide" element={<AdminSizeGuidePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
