import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PageFallback } from "@/components/ui/Feedback";

/* Public pages are loaded on demand so the first visit only ships what it needs. */
const HomePage = lazy(() => import("@/pages/HomePage").then((module) => ({ default: module.HomePage })));
const AboutPage = lazy(() => import("@/pages/AboutPage").then((module) => ({ default: module.AboutPage })));
const ProductsPage = lazy(() => import("@/pages/ProductsPage").then((module) => ({ default: module.ProductsPage })));
const ProductDetailPage = lazy(() =>
  import("@/pages/ProductDetailPage").then((module) => ({ default: module.ProductDetailPage })),
);
const CartPage = lazy(() => import("@/pages/CartPage").then((module) => ({ default: module.CartPage })));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage").then((module) => ({ default: module.CheckoutPage })));
const OrderSuccessPage = lazy(() =>
  import("@/pages/OrderSuccessPage").then((module) => ({ default: module.OrderSuccessPage })),
);
const TrackOrderPage = lazy(() =>
  import("@/pages/TrackOrderPage").then((module) => ({ default: module.TrackOrderPage })),
);
const ContactPage = lazy(() => import("@/pages/ContactPage").then((module) => ({ default: module.ContactPage })));
const PrivacyPage = lazy(() => import("@/pages/PrivacyPage").then((module) => ({ default: module.PrivacyPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage").then((module) => ({ default: module.NotFoundPage })));

/* The administration area, including its charts and PDF tools, is never sent to shoppers. */
const AdminLoginPage = lazy(() =>
  import("@/pages/admin/AdminLoginPage").then((module) => ({ default: module.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import("@/pages/admin/AdminDashboardPage").then((module) => ({ default: module.AdminDashboardPage })),
);
const AdminOrdersPage = lazy(() =>
  import("@/pages/admin/AdminOrdersPage").then((module) => ({ default: module.AdminOrdersPage })),
);
const AdminProductsPage = lazy(() =>
  import("@/pages/admin/AdminProductsPage").then((module) => ({ default: module.AdminProductsPage })),
);
const AdminProductFormPage = lazy(() =>
  import("@/pages/admin/AdminProductFormPage").then((module) => ({ default: module.AdminProductFormPage })),
);
const AdminCategoriesPage = lazy(() =>
  import("@/pages/admin/AdminCategoriesPage").then((module) => ({ default: module.AdminCategoriesPage })),
);
const AdminInventoryPage = lazy(() =>
  import("@/pages/admin/AdminInventoryPage").then((module) => ({ default: module.AdminInventoryPage })),
);
const AdminCustomersPage = lazy(() =>
  import("@/pages/admin/AdminCustomersPage").then((module) => ({ default: module.AdminCustomersPage })),
);
const AdminMessagesPage = lazy(() =>
  import("@/pages/admin/AdminMessagesPage").then((module) => ({ default: module.AdminMessagesPage })),
);
const AdminTestimonialsPage = lazy(() =>
  import("@/pages/admin/AdminTestimonialsPage").then((module) => ({ default: module.AdminTestimonialsPage })),
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminSettingsPage").then((module) => ({ default: module.AdminSettingsPage })),
);
const AdminExpensesPage = lazy(() =>
  import("@/pages/admin/AdminExpensesPage").then((module) => ({ default: module.AdminExpensesPage })),
);

export function App() {
  const location = useLocation();

  return (
    <ErrorBoundary resetKey={location.pathname}>
      <ScrollToTop />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success" element={<OrderSuccessPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/new" element={<AdminProductFormPage />} />
            <Route path="products/:id" element={<AdminProductFormPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="expenses" element={<AdminExpensesPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="messages" element={<AdminMessagesPage />} />
            <Route path="testimonials" element={<AdminTestimonialsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
