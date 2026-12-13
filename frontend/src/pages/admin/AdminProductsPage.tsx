import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Edit3,
  Package,
  Plus,
  Trash2,
} from "lucide-react";
import type { Category, Product } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { cn, formatMoney, formatNumber, toNumber } from "@/lib/format";
import {
  AdminEmpty,
  AdminPagination,
  AdminSearch,
  ConfirmDialog,
} from "@/components/admin/AdminUI";
import { SmartImage } from "@/components/ui/SmartImage";
import { Spinner } from "@/components/ui/Feedback";

export function AdminProductsPage() {
  const { success, error: toastError } = useToast();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);

  useSEO({ title: "Products", noIndex: true });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("per_page", "20");
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    return `/admin/products?${params.toString()}`;
  }, [page, search, status, type, category]);

  const { data: products, meta, loading, error, refetch } = useFetch<Product[]>(query);
  const { data: categories } = useFetch<Category[]>("/admin/categories");

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/admin/products/${deleting.id}`);
      success("Product deleted.");
      setDeleting(null);
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The product could not be deleted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Catalogue</h2>
          <p className="text-xs text-stone-500">Create and maintain produce and livestock listings.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/products" className="admin-btn-secondary">
            <ArrowUpRight className="h-4 w-4" />
            View store
          </Link>
          <Link to="/admin/products/new" className="admin-btn-primary">
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-stone-200 p-4 lg:flex-row lg:items-center">
          <AdminSearch value={searchInput} onChange={setSearchInput} placeholder="Search name or SKU…" className="lg:w-72" />
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className="admin-input"
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {(categories || []).map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              className="admin-input"
              aria-label="Filter by type"
            >
              <option value="">All types</option>
              <option value="produce">Produce</option>
              <option value="livestock">Livestock</option>
            </select>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="admin-input col-span-2 sm:col-span-1"
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Spinner className="h-5 w-5 text-leaf-600" />
          </div>
        ) : error ? (
          <AdminEmpty
            title="Products could not be loaded"
            message={error}
            action={
              <button onClick={refetch} className="admin-btn-primary">
                Try again
              </button>
            }
          />
        ) : (products || []).length === 0 ? (
          <AdminEmpty
            title="No products found"
            message={
              search || status || type || category
                ? "Adjust your filters or search for a different product."
                : "Add your first product to start building the catalogue."
            }
            action={
              <Link to="/admin/products/new" className="admin-btn-primary">
                <Plus className="h-4 w-4" />
                Add product
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Retail</th>
                    <th>Wholesale</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(products || []).map((product) => {
                    const low =
                      toNumber(product.low_stock_threshold) > 0 &&
                      toNumber(product.stock_quantity) <= toNumber(product.low_stock_threshold);
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <SmartImage
                              src={product.primary_image || product.images?.[0]?.image_url}
                              alt={product.name}
                              className="h-10 w-10 shrink-0 rounded-lg"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-forest-900">{product.name}</p>
                              <p className="text-[10px] text-stone-400">
                                {product.sku || "No SKU"} · {product.unit}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="text-[11px]">{product.category?.name || "—"}</td>
                        <td>
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                              product.product_type === "livestock"
                                ? "bg-earth-100 text-earth-700"
                                : "bg-leaf-50 text-leaf-700",
                            )}
                          >
                            {product.product_type}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-xs font-semibold text-forest-800">
                          {formatMoney(product.retail_price)}
                        </td>
                        <td className="whitespace-nowrap text-[11px]">
                          {product.wholesale_enabled && product.wholesale_price != null ? (
                            <span className="font-semibold text-leaf-700">{formatMoney(product.wholesale_price)}</span>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap text-xs">
                          <span className={cn("font-bold", low ? "text-amber-700" : "text-stone-700")}>
                            {formatNumber(product.stock_quantity)}
                          </span>{" "}
                          <span className="text-[10px] text-stone-400">{product.unit}</span>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                                product.is_active ? "bg-leaf-50 text-leaf-700" : "bg-stone-100 text-stone-500",
                              )}
                            >
                              {product.is_active ? "Active" : "Hidden"}
                            </span>
                            {product.is_featured && (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700">
                                Featured
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/admin/products/${product.id}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-forest-50 hover:text-forest-700"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleting(product)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination meta={meta} onPage={setPage} />
          </>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-3 text-[11px] text-stone-500">
        <Package className="h-4 w-4 text-leaf-600" />
        Product prices and stock are authoritative in the backend. Customer carts are always repriced when an order is placed.
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete product"
        message={`Delete “${deleting?.name}”? This hides the product from the public catalogue and admin lists. Existing orders keep their saved item details.`}
        confirmLabel="Delete product"
        busy={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
