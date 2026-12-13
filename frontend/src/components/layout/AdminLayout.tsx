import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Package,
  ReceiptText,
  Settings,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/ui/Logo";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageFallback } from "@/components/ui/Feedback";
import { cn } from "@/lib/format";

const navItems = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/expenses", label: "Expenses & reports", icon: ReceiptText },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/messages", label: "Messages", icon: Mail },
  { to: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { to: "/admin/settings", label: "Business settings", icon: Settings },
];

const titleMap: Record<string, string> = {
  "/admin": "Dashboard overview",
  "/admin/orders": "Order management",
  "/admin/products": "Product catalogue",
  "/admin/products/new": "Add a product",
  "/admin/categories": "Categories",
  "/admin/inventory": "Inventory & livestock",
  "/admin/expenses": "Expenses & reports",
  "/admin/customers": "Customers",
  "/admin/messages": "Contact messages",
  "/admin/testimonials": "Testimonials",
  "/admin/settings": "Business settings",
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { info } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const isProductForm = /^\/admin\/products\/(new|\d+)$/.test(location.pathname);
  const title = isProductForm
    ? location.pathname.endsWith("/new")
      ? "Add a product"
      : "Edit product"
    : titleMap[location.pathname] || "Administration";

  const handleLogout = async () => {
    await logout();
    info("You have signed out.");
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F5F3EE]">
      {mobileOpen && (
        <button
          className="fixed inset-0 z-40 bg-forest-950/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close admin menu"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-forest-900/10 bg-forest-900 text-forest-100 transition-transform duration-300 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
          <Link to="/admin">
            <Logo light compact />
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-forest-200 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 pt-4">
          <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-forest-200">
            <BarChart3 className="h-3.5 w-3.5 text-earth-300" />
            Business administration
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition",
                  isActive
                    ? "bg-white text-forest-900 shadow-sm"
                    : "text-forest-200 hover:bg-white/5 hover:text-white",
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold text-forest-200 transition hover:bg-white/5 hover:text-white"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            View public store
            <ArrowLeft className="ml-auto h-3 w-3" />
          </Link>
          <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-earth-300 text-sm font-bold text-forest-900">
              {(user?.full_name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">{user?.full_name}</p>
              <p className="truncate text-[10px] text-forest-300">{user?.role?.label || "Administrator"}</p>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-forest-300 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center gap-4 border-b border-stone-200 bg-[#F5F3EE]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf-600">SENGA FRESH FARM</p>
            <h1 className="truncate font-sans text-lg font-bold text-forest-900">{title}</h1>
          </div>
          <Link to="/admin/products/new" className="btn-primary min-h-10 px-4 py-2 text-xs">
            <Package className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add product</span>
          </Link>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <div className="fixed bottom-4 left-4 z-20 rounded-full border border-stone-200 bg-white p-1.5 shadow-card lg:hidden">
        <LogoMark className="h-8 w-8" />
      </div>
    </div>
  );
}
