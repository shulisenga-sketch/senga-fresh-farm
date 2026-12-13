import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  ClipboardList,
  Edit3,
  History,
  Loader2,
  PackagePlus,
  PawPrint,
  Plus,
  RefreshCw,
  Trash2,
  Warehouse,
} from "lucide-react";
import type { ApiResponse, InventoryMovement, LivestockRecord, Product } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import {
  availabilityLabel,
  cn,
  formatDateTime,
  formatMoney,
  formatNumber,
  toNumber,
  unitLabel,
} from "@/lib/format";
import {
  AdminEmpty,
  AdminPagination,
  AdminSearch,
  ConfirmDialog,
  Modal,
} from "@/components/admin/AdminUI";
import { SmartImage } from "@/components/ui/SmartImage";
import { Spinner } from "@/components/ui/Feedback";

type Tab = "stock" | "livestock" | "movements";

const TABS: Array<{ id: Tab; label: string; icon: typeof Boxes }> = [
  { id: "stock", label: "Stock levels", icon: Warehouse },
  { id: "livestock", label: "Livestock records", icon: PawPrint },
  { id: "movements", label: "Stock movements", icon: History },
];

export function AdminInventoryPage() {
  const [tab, setTab] = useState<Tab>("stock");

  useSEO({ title: "Inventory & livestock", noIndex: true });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-sans text-base font-bold text-forest-900">Inventory & livestock</h2>
        <p className="text-xs text-stone-500">
          Track produce stock, record individual animals and review every stock movement.
        </p>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="flex flex-wrap gap-1 border-b border-stone-200 bg-[#FAF8F2] p-2" role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                tab === id
                  ? "bg-white text-forest-900 shadow-sm ring-1 ring-stone-200"
                  : "text-stone-500 hover:bg-white/60 hover:text-forest-800",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {tab === "stock" ? <StockPanel /> : tab === "livestock" ? <LivestockPanel /> : <MovementsPanel />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stock                                                               */
/* ------------------------------------------------------------------ */

function StockPanel() {
  const { success, error: toastError } = useToast();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [adjusting, setAdjusting] = useState<Product | null>(null);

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
    if (lowOnly) params.set("low_stock", "true");
    if (includeInactive) params.set("include_inactive", "true");
    return `/admin/inventory?${params.toString()}`;
  }, [page, search, lowOnly, includeInactive]);

  const { data: products, meta, loading, error, refetch } = useFetch<Product[]>(query);

  return (
    <div>
      <div className="space-y-3 border-b border-stone-200 p-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <AdminSearch
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search stock by product name or SKU…"
            className="flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLowOnly((value) => !value);
                setPage(1);
              }}
              className={cn(
                "admin-btn-secondary",
                lowOnly && "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100",
              )}
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Low stock only
            </button>
            <button
              type="button"
              onClick={() => {
                setIncludeInactive((value) => !value);
                setPage(1);
              }}
              className={cn(
                "admin-btn-secondary",
                includeInactive && "border-forest-300 bg-forest-50 text-forest-800",
              )}
            >
              <Boxes className="h-3.5 w-3.5" />
              {includeInactive ? "Showing inactive" : "Active only"}
            </button>
          </div>
        </div>
        <p className="text-[11px] text-stone-500">
          Stock is deducted automatically when orders are recorded and restored when an order is cancelled. Use an
          adjustment to correct counts after physical stock-taking.
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error ? (
        <AdminEmpty
          title="Inventory could not be loaded"
          message={error}
          action={
            <button onClick={refetch} className="admin-btn-primary">
              Try again
            </button>
          }
        />
      ) : (products || []).length === 0 ? (
        <AdminEmpty
          title="No stock records found"
          message={search || lowOnly ? "Try clearing the search or low-stock filter." : "Add products to start tracking stock."}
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
                  <th>Stock</th>
                  <th>Low-stock at</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(products || []).map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={product.primary_image}
                          alt={product.name}
                          className="h-10 w-10 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-forest-900">{product.name}</p>
                          <p className="text-[10px] text-stone-400">
                            {product.sku} · {product.product_type}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-[11px] text-stone-500">{product.category?.name || "—"}</td>
                    <td className="whitespace-nowrap">
                      <span
                        className={cn(
                          "text-sm font-bold",
                          product.availability === "out_of_stock"
                            ? "text-rose-600"
                            : product.availability === "low_stock"
                              ? "text-amber-600"
                              : "text-forest-800",
                        )}
                      >
                        {formatNumber(product.stock_quantity)}
                      </span>
                      <span className="ml-1 text-[10px] text-stone-400">{unitLabel(product.unit)}</span>
                    </td>
                    <td className="whitespace-nowrap text-[11px] text-stone-500">
                      {formatNumber(product.low_stock_threshold)} {unitLabel(product.unit)}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                          product.availability === "in_stock" && "bg-leaf-50 text-leaf-700",
                          product.availability === "low_stock" && "bg-amber-50 text-amber-700",
                          product.availability === "out_of_stock" && "bg-rose-50 text-rose-700",
                          product.availability === "unavailable" && "bg-stone-100 text-stone-500",
                        )}
                      >
                        {availabilityLabel(product.availability)}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setAdjusting(product)}
                        className="admin-btn-secondary px-3 py-1.5 text-[11px]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination meta={meta} onPage={setPage} />
        </>
      )}

      <AdjustStockModal
        product={adjusting}
        onClose={() => setAdjusting(null)}
        onSaved={() => {
          setAdjusting(null);
          success("Stock adjusted.");
          refetch();
        }}
        onError={(message) => toastError(message)}
      />
    </div>
  );
}

function AdjustStockModal({
  product,
  onClose,
  onSaved,
  onError,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) {
      setDirection("add");
      setQuantity("");
      setNote("");
      setFormError(null);
    }
  }, [product]);

  if (!product) return null;

  const current = toNumber(product.stock_quantity);
  const amount = Number(quantity) || 0;
  const result = direction === "add" ? current + amount : current - amount;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter a quantity greater than zero.");
      return;
    }
    if (!note.trim()) {
      setFormError("Add a reason for this adjustment so it can be audited later.");
      return;
    }
    if (result < 0) {
      setFormError("This adjustment would make stock negative.");
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiResponse<InventoryMovement>>("/admin/inventory/adjustments", {
        product_id: product.id,
        quantity_change: direction === "add" ? amount : -amount,
        note: note.trim(),
      });
      onSaved();
    } catch (err) {
      const message = getApiError(err, "The stock adjustment could not be saved.");
      setFormError(message);
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title="Adjust stock"
      subtitle={`${product.name} · ${product.sku}`}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-btn-secondary" disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="stock-adjust-form" className="admin-btn-primary" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving…" : "Save adjustment"}
          </button>
        </div>
      }
    >
      <form id="stock-adjust-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-5 text-rose-800">
            {formError}
          </div>
        )}

        <div className="rounded-xl border border-stone-200 bg-[#FAF8F2] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Current stock</p>
          <p className="mt-1 text-lg font-bold text-forest-900">
            {formatNumber(current)} <span className="text-xs font-semibold text-stone-500">{unitLabel(product.unit)}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setDirection("add")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition",
              direction === "add"
                ? "border-leaf-300 bg-leaf-50 text-leaf-800"
                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
            )}
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" />
            Add stock
          </button>
          <button
            type="button"
            onClick={() => setDirection("remove")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition",
              direction === "remove"
                ? "border-rose-300 bg-rose-50 text-rose-800"
                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
            )}
          >
            <ArrowDownToLine className="h-3.5 w-3.5" />
            Remove stock
          </button>
        </div>

        <div>
          <label className="admin-label">Quantity ({unitLabel(product.unit)}) *</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              setFormError(null);
            }}
            className="admin-input"
            placeholder="0"
            required
          />
        </div>

        <div>
          <label className="admin-label">Reason *</label>
          <textarea
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setFormError(null);
            }}
            className="admin-input min-h-20"
            placeholder="e.g. Stock-take correction, new harvest, spoilage"
            maxLength={2000}
            required
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-stone-200 px-4 py-3 text-xs">
          <span className="font-semibold text-stone-500">New stock level</span>
          <span className={cn("font-bold", result < 0 ? "text-rose-600" : "text-forest-900")}>
            {formatNumber(result)} {unitLabel(product.unit)}
          </span>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Livestock                                                           */
/* ------------------------------------------------------------------ */

interface AnimalForm {
  product_id: string;
  tag_number: string;
  breed: string;
  gender: string;
  age_months: string;
  weight_kg: string;
  health_status: string;
  health_notes: string;
  price: string;
  status: "available" | "reserved" | "sold";
}

const emptyAnimal: AnimalForm = {
  product_id: "",
  tag_number: "",
  breed: "",
  gender: "",
  age_months: "",
  weight_kg: "",
  health_status: "",
  health_notes: "",
  price: "",
  status: "available",
};

function LivestockPanel() {
  const { success, error: toastError } = useToast();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LivestockRecord | null>(null);
  const [form, setForm] = useState<AnimalForm>(emptyAnimal);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<LivestockRecord | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    return `/admin/livestock${params.toString() ? `?${params.toString()}` : ""}`;
  }, [search, status]);

  const { data: records, loading, error, refetch } = useFetch<LivestockRecord[]>(query);
  const { data: livestockProducts } = useFetch<Product[]>("/admin/products?per_page=100&type=livestock");

  const productMap = useMemo(() => {
    const map = new Map<number, Product>();
    (livestockProducts || []).forEach((product) => map.set(product.id, product));
    return map;
  }, [livestockProducts]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyAnimal,
      product_id: livestockProducts?.[0] ? String(livestockProducts[0].id) : "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (record: LivestockRecord) => {
    setEditing(record);
    setForm({
      product_id: String(record.product_id),
      tag_number: record.tag_number || "",
      breed: record.breed || "",
      gender: record.gender || "",
      age_months: record.age_months != null ? String(record.age_months) : "",
      weight_kg: record.weight_kg != null ? String(toNumber(record.weight_kg)) : "",
      health_status: record.health_status || "",
      health_notes: record.health_notes || "",
      price: record.price != null ? String(toNumber(record.price)) : "",
      status: record.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const update = <K extends keyof AnimalForm>(key: K, value: AnimalForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.product_id) {
      setFormError("Choose the livestock listing this animal belongs to.");
      return;
    }
    if (!form.tag_number.trim()) {
      setFormError("A tag or identification number is required.");
      return;
    }
    const payload = {
      product_id: Number(form.product_id),
      tag_number: form.tag_number.trim(),
      breed: form.breed.trim(),
      gender: form.gender.trim(),
      age_months: form.age_months === "" ? null : Number(form.age_months),
      weight_kg: form.weight_kg === "" ? null : Number(form.weight_kg),
      health_status: form.health_status.trim(),
      health_notes: form.health_notes.trim(),
      price: form.price === "" ? null : Number(form.price),
      status: form.status,
    };
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await api.put<ApiResponse<LivestockRecord>>(`/admin/livestock/${editing.id}`, payload);
        success("Animal record updated.");
      } else {
        await api.post<ApiResponse<LivestockRecord>>("/admin/livestock", payload);
        success("Animal record created.");
      }
      setModalOpen(false);
      refetch();
    } catch (err) {
      setFormError(getApiError(err, "The animal record could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/admin/livestock/${deleting.id}`);
      success("Animal record deleted.");
      setDeleting(null);
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The animal record could not be deleted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="space-y-3 border-b border-stone-200 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <AdminSearch
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search by tag number or breed…"
            className="flex-1"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="admin-input sm:w-44"
            aria-label="Filter livestock by status"
          >
            <option value="">All statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
          </select>
          <button type="button" onClick={openCreate} className="admin-btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Add animal
          </button>
        </div>
        <p className="text-[11px] leading-5 text-stone-500">
          Individual animal records are optional and only for livestock you choose to track. Availability and pricing on
          the storefront still come from the livestock product listing.
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error ? (
        <AdminEmpty
          title="Livestock records could not be loaded"
          message={error}
          action={
            <button onClick={refetch} className="admin-btn-primary">
              Try again
            </button>
          }
        />
      ) : (records || []).length === 0 ? (
        <AdminEmpty
          title={search || status ? "No matching animals" : "No animal records yet"}
          message={
            search || status
              ? "Try a different tag, breed or status."
              : "Add individual animals when you want to track tags, weights and health notes."
          }
          action={
            livestockProducts && livestockProducts.length > 0 ? (
              <button onClick={openCreate} className="admin-btn-primary">
                <Plus className="h-4 w-4" />
                Add animal
              </button>
            ) : (
              <Link to="/admin/products/new" className="admin-btn-primary">
                <PackagePlus className="h-4 w-4" />
                Create a livestock product
              </Link>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tag</th>
                <th>Listing</th>
                <th>Details</th>
                <th>Health</th>
                <th>Price</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {(records || []).map((record) => {
                const product = productMap.get(record.product_id);
                return (
                  <tr key={record.id}>
                    <td>
                      <p className="font-mono text-[11px] font-bold text-forest-900">{record.tag_number}</p>
                      <p className="text-[10px] text-stone-400">Added {formatDateTime(record.created_at)}</p>
                    </td>
                    <td className="text-[11px] text-stone-600">{product?.name || `Product #${record.product_id}`}</td>
                    <td>
                      <p className="text-[11px] text-stone-600">
                        {[record.breed, record.gender].filter(Boolean).join(" · ") || "—"}
                      </p>
                      <p className="text-[10px] text-stone-400">
                        {record.age_months != null ? `${record.age_months} months` : "Age not recorded"}
                        {record.weight_kg != null ? ` · ${formatNumber(record.weight_kg)} kg` : ""}
                      </p>
                    </td>
                    <td className="max-w-[220px]">
                      <p className="truncate text-[11px] font-semibold text-stone-700">
                        {record.health_status || "Not recorded"}
                      </p>
                      {record.health_notes && (
                        <p className="truncate text-[10px] text-stone-400">{record.health_notes}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs font-bold text-forest-800">
                      {record.price != null ? formatMoney(record.price) : "—"}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                          record.status === "available" && "bg-leaf-50 text-leaf-700",
                          record.status === "reserved" && "bg-amber-50 text-amber-700",
                          record.status === "sold" && "bg-stone-100 text-stone-500",
                        )}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(record)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-forest-50 hover:text-forest-700"
                          aria-label={`Edit animal ${record.tag_number}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(record)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete animal ${record.tag_number}`}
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit animal record" : "Add animal record"}
        subtitle="Track individual livestock for your own records. These details are not published automatically."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="admin-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="animal-form" className="admin-btn-primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : editing ? "Save changes" : "Create record"}
            </button>
          </div>
        }
      >
        <form id="animal-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-5 text-rose-800">
              {formError}
            </div>
          )}

          {livestockProducts && livestockProducts.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
              No livestock products exist yet. Create a product with the type “Livestock” before adding animal records.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="admin-label">Livestock listing *</label>
              <select
                value={form.product_id}
                onChange={(event) => update("product_id", event.target.value)}
                className="admin-input"
                required
              >
                <option value="">Select a livestock product</option>
                {(livestockProducts || []).map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {formatMoney(product.retail_price)}/{unitLabel(product.unit)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Tag / ID *</label>
              <input
                value={form.tag_number}
                onChange={(event) => update("tag_number", event.target.value)}
                className="admin-input"
                placeholder="e.g. SFF-C-014"
                maxLength={80}
                required
              />
            </div>
            <div>
              <label className="admin-label">Breed</label>
              <input value={form.breed} onChange={(event) => update("breed", event.target.value)} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Gender</label>
              <select value={form.gender} onChange={(event) => update("gender", event.target.value)} className="admin-input">
                <option value="">Not recorded</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Age (months)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.age_months}
                onChange={(event) => update("age_months", event.target.value)}
                className="admin-input"
              />
            </div>
            <div>
              <label className="admin-label">Weight (kg)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.weight_kg}
                onChange={(event) => update("weight_kg", event.target.value)}
                className="admin-input"
              />
            </div>
            <div>
              <label className="admin-label">Price (TZS)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) => update("price", event.target.value)}
                className="admin-input"
                placeholder="Optional individual price"
              />
            </div>
            <div>
              <label className="admin-label">Health status</label>
              <input
                value={form.health_status}
                onChange={(event) => update("health_status", event.target.value)}
                className="admin-input"
                placeholder="e.g. Healthy, under observation"
              />
            </div>
            <div>
              <label className="admin-label">Record status</label>
              <select
                value={form.status}
                onChange={(event) => update("status", event.target.value as AnimalForm["status"])}
                className="admin-input"
              >
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Health notes</label>
              <textarea
                value={form.health_notes}
                onChange={(event) => update("health_notes", event.target.value)}
                className="admin-input min-h-20"
                placeholder="Vaccination, treatment or observation notes"
                maxLength={2000}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete animal record"
        message={`Delete the record for “${deleting?.tag_number}”? This does not change the livestock product listing or its stock.`}
        confirmLabel="Delete record"
        busy={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Movements                                                           */
/* ------------------------------------------------------------------ */

const MOVEMENT_TYPES = [
  { value: "", label: "All movement types" },
  { value: "sale", label: "Website sale" },
  { value: "manual_order", label: "Recorded order" },
  { value: "restock", label: "Restock" },
  { value: "adjustment", label: "Adjustment" },
  { value: "cancellation", label: "Cancellation" },
];

function movementLabel(type: string) {
  return MOVEMENT_TYPES.find((item) => item.value === type)?.label || type;
}

function movementClasses(type: string) {
  switch (type) {
    case "sale":
      return "bg-sky-50 text-sky-700";
    case "manual_order":
      return "bg-indigo-50 text-indigo-700";
    case "restock":
      return "bg-leaf-50 text-leaf-700";
    case "cancellation":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-stone-100 text-stone-600";
  }
}

function MovementsPanel() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("per_page", "20");
    if (type) params.set("type", type);
    return `/admin/inventory/movements?${params.toString()}`;
  }, [page, type]);

  const { data: movements, meta, loading, error, refetch } = useFetch<InventoryMovement[]>(query);

  return (
    <div>
      <div className="flex flex-col gap-2 border-b border-stone-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-xs font-bold text-forest-900">
            <ClipboardList className="h-4 w-4 text-leaf-600" />
            Audit trail
          </h3>
          <p className="mt-0.5 text-[11px] text-stone-500">
            Sales, recordings, restocks and corrections, newest first.
          </p>
        </div>
        <select
          value={type}
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
          className="admin-input sm:w-52"
          aria-label="Filter movements by type"
        >
          {MOVEMENT_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error ? (
        <AdminEmpty
          title="Stock movements could not be loaded"
          message={error}
          action={
            <button onClick={refetch} className="admin-btn-primary">
              Try again
            </button>
          }
        />
      ) : (movements || []).length === 0 ? (
        <AdminEmpty
          title="No stock movements yet"
          message="Movements appear when orders are placed, stock is adjusted or inventory is restocked."
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Before → after</th>
                  <th>Reference / note</th>
                </tr>
              </thead>
              <tbody>
                {(movements || []).map((movement) => {
                  const change = toNumber(movement.quantity_change);
                  return (
                    <tr key={movement.id}>
                      <td className="whitespace-nowrap text-[11px] text-stone-500">
                        {formatDateTime(movement.created_at)}
                      </td>
                      <td>
                        <p className="text-xs font-semibold text-forest-900">
                          {movement.product?.name || `Product #${movement.product_id}`}
                        </p>
                        <p className="text-[10px] text-stone-400">{movement.product?.sku}</p>
                      </td>
                      <td>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                            movementClasses(movement.type),
                          )}
                        >
                          {movementLabel(movement.type)}
                        </span>
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap text-xs font-bold",
                          change < 0 ? "text-rose-600" : "text-leaf-700",
                        )}
                      >
                        {change > 0 ? "+" : ""}
                        {formatNumber(change)}
                      </td>
                      <td className="whitespace-nowrap text-[11px] text-stone-500">
                        {formatNumber(movement.quantity_before)} → {formatNumber(movement.quantity_after)}
                      </td>
                      <td className="max-w-[260px]">
                        <p className="font-mono text-[10px] text-stone-500">{movement.reference || "—"}</p>
                        {movement.note && <p className="truncate text-[10px] text-stone-400">{movement.note}</p>}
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
  );
}
