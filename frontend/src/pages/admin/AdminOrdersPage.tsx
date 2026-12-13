import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ClipboardList,
  History,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  Save,
  Trash2,
  User,
} from "lucide-react";
import type { ApiResponse, Order, OrderStatus, Product } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import {
  ORDER_FLOW,
  cn,
  formatDateTime,
  formatMoney,
  getMinimumWholesale,
  getUnitPrice,
  orderStatusClasses,
  orderStatusLabel,
  purchaseTypeLabel,
  toNumber,
  unitLabel,
} from "@/lib/format";
import {
  AdminEmpty,
  AdminPagination,
  AdminSearch,
  Modal,
} from "@/components/admin/AdminUI";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Spinner } from "@/components/ui/Feedback";
import { SmartImage } from "@/components/ui/SmartImage";

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "delivered",
  "cancelled",
];

export function AdminOrdersPage() {
  const { success, error: toastError } = useToast();
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [manualOpen, setManualOpen] = useState(false);

  useSEO({ title: "Orders", noIndex: true });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const initial = Number(params.get("order") || 0);
    if (initial > 0) {
      setSelectedId(initial);
      const next = new URLSearchParams(params);
      next.delete("order");
      setParams(next, { replace: true });
    }
    // Only run for the incoming link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const query = useMemo(() => {
    const q = new URLSearchParams();
    q.set("page", String(page));
    q.set("per_page", "20");
    if (search) q.set("search", search);
    if (status) q.set("status", status);
    if (source) q.set("source", source);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    return `/admin/orders?${q.toString()}`;
  }, [page, search, status, source, from, to]);

  const { data: orders, meta, loading, error, refetch } = useFetch<Order[]>(query);

  const openOrder = (id: number) => setSelectedId(id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Orders</h2>
          <p className="text-xs text-stone-500">
            Website, WhatsApp and manually recorded orders, with stock-aware status changes.
          </p>
        </div>
        <button type="button" onClick={() => setManualOpen(true)} className="admin-btn-primary">
          <Plus className="h-4 w-4" />
          Record order
        </button>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="space-y-3 border-b border-stone-200 p-4">
          <div className="flex flex-col gap-2 lg:flex-row">
            <AdminSearch
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search reference, customer name or phone…"
              className="flex-1"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:w-[300px]">
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="admin-input"
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {orderStatusLabel(item)}
                  </option>
                ))}
              </select>
              <select
                value={source}
                onChange={(event) => {
                  setSource(event.target.value);
                  setPage(1);
                }}
                className="admin-input"
                aria-label="Filter by source"
              >
                <option value="">All sources</option>
                <option value="website">Website</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="manual">Manual</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="admin-label">From</label>
              <input
                type="date"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
                className="admin-input"
              />
            </div>
            <div>
              <label className="admin-label">To</label>
              <input
                type="date"
                value={to}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
                className="admin-input"
              />
            </div>
            {(from || to || status || source || search) && (
              <button
                type="button"
                onClick={() => {
                  setFrom("");
                  setTo("");
                  setStatus("");
                  setSource("");
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
                className="admin-btn-secondary py-2.5 text-xs"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Spinner className="h-5 w-5 text-leaf-600" />
          </div>
        ) : error ? (
          <AdminEmpty
            title="Orders could not be loaded"
            message={error}
            action={
              <button onClick={refetch} className="admin-btn-primary">
                Try again
              </button>
            }
          />
        ) : (orders || []).length === 0 ? (
          <AdminEmpty
            title="No orders found"
            message="Orders placed on the website or recorded by your team will appear here."
            action={
              <button onClick={() => setManualOpen(true)} className="admin-btn-primary">
                <Plus className="h-4 w-4" />
                Record an order
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Source</th>
                    <th>Type</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(orders || []).map((order) => (
                    <tr key={order.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => openOrder(order.id)}
                          className="font-mono text-[11px] font-bold text-forest-900 hover:text-leaf-700"
                        >
                          {order.reference}
                        </button>
                      </td>
                      <td>
                        <p className="text-xs font-semibold text-forest-900">{order.customer?.full_name || "—"}</p>
                        <p className="text-[10px] text-stone-400">{order.customer?.phone}</p>
                      </td>
                      <td className="capitalize">{order.source}</td>
                      <td className="text-[11px] capitalize">{order.purchase_type}</td>
                      <td className="whitespace-nowrap font-bold text-forest-800">{formatMoney(order.total, order.currency)}</td>
                      <td>
                        <span className={cn("badge", orderStatusClasses(order.status))}>
                          {orderStatusLabel(order.status)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-[11px] text-stone-500">{formatDateTime(order.created_at)}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => openOrder(order.id)}
                          className="text-[10px] font-bold text-leaf-700 hover:text-leaf-800"
                        >
                          Manage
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
      </div>

      <OrderDetailModal
        orderId={selectedId}
        onClose={() => setSelectedId(null)}
        onChanged={() => refetch()}
      />

      <ManualOrderModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onCreated={() => {
          setManualOpen(false);
          success("Order recorded.");
          refetch();
        }}
        onError={(message) => toastError(message)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Order detail                                                        */
/* ------------------------------------------------------------------ */

function OrderDetailModal({
  orderId,
  onClose,
  onChanged,
}: {
  orderId: number | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { success, error: toastError } = useToast();
  const { data: order, loading, error, refetch, setData } = useFetch<Order>(
    orderId ? `/admin/orders/${orderId}` : null,
  );
  const [newStatus, setNewStatus] = useState<OrderStatus>("pending");
  const [note, setNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [internalNotes, setInternalNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (order) {
      setNewStatus(order.status);
      setInternalNotes(order.internal_notes || "");
      setNote("");
    }
  }, [order?.id, order?.status]);

  const updateStatus = async () => {
    if (!order) return;
    if (newStatus === order.status) {
      toastError("Choose a different status before saving.");
      return;
    }
    setUpdating(true);
    try {
      const response = await api.put<ApiResponse<Order>>(`/admin/orders/${order.id}/status`, {
        status: newStatus,
        note,
      });
      setData(response.data.data);
      success("Order status updated.");
      setNote("");
      refetch();
      onChanged();
    } catch (err) {
      toastError(getApiError(err, "The order status could not be updated."));
    } finally {
      setUpdating(false);
    }
  };

  const saveNotes = async () => {
    if (!order) return;
    setSavingNotes(true);
    try {
      const response = await api.put<ApiResponse<Order>>(`/admin/orders/${order.id}/notes`, {
        notes: internalNotes,
      });
      setData(response.data.data);
      success("Internal notes saved.");
      onChanged();
    } catch (err) {
      toastError(getApiError(err, "The notes could not be saved."));
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <Modal
      open={Boolean(orderId)}
      onClose={onClose}
      title="Order details"
      subtitle={order ? `${order.reference} · ${formatDateTime(order.created_at)}` : undefined}
      size="xl"
    >
      {loading ? (
        <div className="flex min-h-56 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error || !order ? (
        <AdminEmpty title="Order could not be loaded" message={error || undefined} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span className="rounded-full bg-stone-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-600">
              {order.source}
            </span>
            <span className="rounded-full bg-earth-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-earth-700">
              {purchaseTypeLabel(order.purchase_type)}
            </span>
            <span className="ml-auto font-display text-xl font-semibold text-forest-800">
              {formatMoney(order.total, order.currency)}
            </span>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-stone-200 p-4">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                <User className="h-3.5 w-3.5" />
                Customer
              </p>
              <p className="mt-2 text-sm font-bold text-forest-900">{order.customer?.full_name}</p>
              <a href={`tel:${order.customer?.phone}`} className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-leaf-700">
                <Phone className="h-3 w-3" />
                {order.customer?.phone}
              </a>
              {order.customer?.email && <p className="mt-1 text-[11px] text-stone-500">{order.customer.email}</p>}
              {order.customer?.location && <p className="mt-1 text-[11px] text-stone-500">{order.customer.location}</p>}
              {order.customer?.address && <p className="text-[11px] text-stone-500">{order.customer.address}</p>}
            </div>

            <div className="rounded-xl border border-stone-200 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Fulfilment</p>
              <p className="mt-2 text-xs font-semibold capitalize text-forest-900">
                {order.delivery_method === "pickup" ? "Collection" : "Delivery"}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-stone-500">
                {order.delivery_location}
                {order.delivery_address ? ` · ${order.delivery_address}` : ""}
              </p>
              {order.notes && (
                <p className="mt-2 rounded-lg bg-stone-50 px-2.5 py-2 text-[11px] leading-5 text-stone-600">
                  <span className="font-bold">Customer notes:</span> {order.notes}
                </p>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-stone-200">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th className="text-right">Line total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <p className="text-xs font-bold text-forest-900">{item.product_name}</p>
                      <p className="text-[10px] text-stone-400">{item.sku}</p>
                    </td>
                    <td className="text-[11px] capitalize">{item.purchase_type}</td>
                    <td className="whitespace-nowrap text-xs">
                      {toNumber(item.quantity)} {unitLabel(item.unit)}
                    </td>
                    <td className="whitespace-nowrap text-xs">{formatMoney(item.unit_price, order.currency)}</td>
                    <td className="whitespace-nowrap text-right text-xs font-bold text-forest-800">
                      {formatMoney(item.line_total, order.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-1.5 bg-[#FAF8F2] px-4 py-3 text-xs">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span>{formatMoney(order.subtotal, order.currency)}</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>Delivery fee</span>
                <span>{formatMoney(order.delivery_fee, order.currency)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-1.5 font-bold text-forest-900">
                <span>Total</span>
                <span>{formatMoney(order.total, order.currency)}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-stone-200 p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold text-forest-900">
                <ClipboardList className="h-4 w-4 text-leaf-600" />
                Update status
              </h3>
              {order.status === "cancelled" ? (
                <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[11px] leading-5 text-rose-700">
                  This order is cancelled. Cancelled orders cannot be moved to another status.
                </p>
              ) : (
                <>
                  <select
                    value={newStatus}
                    onChange={(event) => setNewStatus(event.target.value as OrderStatus)}
                    className="admin-input mt-3"
                  >
                    {STATUS_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {orderStatusLabel(item)}
                      </option>
                    ))}
                  </select>
                  <input
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Optional status note"
                    className="admin-input mt-2"
                    maxLength={2000}
                  />
                  <button
                    type="button"
                    onClick={updateStatus}
                    disabled={updating || newStatus === order.status}
                    className="admin-btn-primary mt-2 w-full"
                  >
                    {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save status
                  </button>
                  <p className="mt-2 text-[10px] leading-5 text-stone-400">
                    Cancelling an order restores its stock automatically.
                  </p>
                </>
              )}
            </div>

            <div className="rounded-xl border border-stone-200 p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold text-forest-900">
                <MessageCircle className="h-4 w-4 text-leaf-600" />
                Internal notes
              </h3>
              <textarea
                value={internalNotes}
                onChange={(event) => setInternalNotes(event.target.value)}
                className="admin-input mt-3 min-h-24"
                placeholder="Private notes for the farm team"
                maxLength={5000}
              />
              <button
                type="button"
                onClick={saveNotes}
                disabled={savingNotes}
                className="admin-btn-secondary mt-2 w-full"
              >
                {savingNotes && <Loader2 className="h-4 w-4 animate-spin" />}
                Save notes
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold text-forest-900">
              <History className="h-4 w-4 text-leaf-600" />
              Status history
            </h3>
            <ol className="mt-3 space-y-3">
              {(order.status_history || []).map((entry, index) => (
                <li key={`${entry.id || index}`} className="relative border-l border-stone-200 pl-4">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-leaf-500" />
                  <p className="text-[11px] font-bold text-forest-900">{orderStatusLabel(entry.status)}</p>
                  {entry.note && <p className="text-[11px] leading-5 text-stone-500">{entry.note}</p>}
                  <p className="text-[10px] text-stone-400">{formatDateTime(entry.created_at)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Manual order                                                        */
/* ------------------------------------------------------------------ */

interface ManualLine {
  key: number;
  product_id: string;
  quantity: string;
  purchase_type: "retail" | "wholesale";
}

let lineKey = 1;

const emptyManual = {
  full_name: "",
  phone: "",
  email: "",
  delivery_location: "",
  delivery_address: "",
  delivery_method: "delivery" as "delivery" | "pickup",
  notes: "",
  source: "whatsapp",
  status: "pending",
  delivery_fee: "",
};

function ManualOrderModal({
  open,
  onClose,
  onCreated,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  onError: (message: string) => void;
}) {
  const { data: products } = useFetch<Product[]>(
    open ? "/admin/products?per_page=100&status=active" : null,
  );
  const [form, setForm] = useState(emptyManual);
  const [lines, setLines] = useState<ManualLine[]>([
    { key: lineKey++, product_id: "", quantity: "1", purchase_type: "retail" },
  ]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setForm(emptyManual);
      setLines([{ key: lineKey++, product_id: "", quantity: "1", purchase_type: "retail" }]);
      setFormError(null);
    }
  }, [open]);

  const update = (field: keyof typeof emptyManual, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(null);
  };

  const productById = useMemo(() => {
    const map = new Map<number, Product>();
    (products || []).forEach((product) => map.set(product.id, product));
    return map;
  }, [products]);

  const estimate = lines.reduce((sum, line) => {
    const product = productById.get(Number(line.product_id));
    if (!product) return sum;
    return sum + getUnitPrice(product, line.purchase_type) * (Number(line.quantity) || 0);
  }, 0);

  const updateLine = (key: number, patch: Partial<ManualLine>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
    setFormError(null);
  };

  const addLine = () => {
    setLines((current) => [
      ...current,
      { key: lineKey++, product_id: "", quantity: "1", purchase_type: "retail" },
    ]);
  };

  const removeLine = (key: number) => {
    setLines((current) => (current.length === 1 ? current : current.filter((line) => line.key !== key)));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (form.full_name.trim().length < 2) {
      setFormError("Enter the customer's full name.");
      return;
    }
    if (!form.phone.trim()) {
      setFormError("Enter the customer's phone number.");
      return;
    }
    if (!form.delivery_location.trim()) {
      setFormError("Enter the customer's location.");
      return;
    }
    if (form.delivery_method === "delivery" && !form.delivery_address.trim()) {
      setFormError("A delivery address is required for delivery orders.");
      return;
    }
    const validLines = lines.filter((line) => line.product_id && Number(line.quantity) > 0);
    if (validLines.length === 0) {
      setFormError("Add at least one product line.");
      return;
    }

    setSaving(true);
    try {
      await api.post("/admin/orders", {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        delivery_location: form.delivery_location.trim(),
        delivery_address: form.delivery_address.trim(),
        delivery_method: form.delivery_method,
        notes: form.notes.trim(),
        source: form.source,
        status: form.status,
        delivery_fee: form.delivery_fee === "" ? null : Number(form.delivery_fee),
        items: validLines.map((line) => ({
          product_id: Number(line.product_id),
          quantity: Number(line.quantity),
          purchase_type: line.purchase_type,
        })),
      });
      onCreated();
    } catch (err) {
      const message = getApiError(err, "The order could not be recorded.");
      setFormError(message);
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record a WhatsApp or manual order"
      subtitle="Use this when an order was agreed by phone, WhatsApp or in person. Stock is deducted immediately."
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-stone-500">
            Estimate: <span className="font-bold text-forest-900">{formatMoney(estimate)}</span> before delivery fee
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="admin-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="manual-order-form" className="admin-btn-primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Recording…" : "Record order"}
            </button>
          </div>
        </div>
      }
    >
      <form id="manual-order-form" onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="text-xs font-medium leading-5 text-rose-800">{formError}</p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="admin-label">Customer name *</label>
            <input value={form.full_name} onChange={(event) => update("full_name", event.target.value)} className="admin-input" required />
          </div>
          <div>
            <label className="admin-label">Phone *</label>
            <input value={form.phone} onChange={(event) => update("phone", event.target.value)} className="admin-input" placeholder="+255 7XX XXX XXX" required />
          </div>
          <div>
            <label className="admin-label">Email</label>
            <input type="email" value={form.email} onChange={(event) => update("email", event.target.value)} className="admin-input" />
          </div>
          <div>
            <label className="admin-label">Location *</label>
            <input value={form.delivery_location} onChange={(event) => update("delivery_location", event.target.value)} className="admin-input" required />
          </div>
          <div>
            <label className="admin-label">Delivery method</label>
            <select value={form.delivery_method} onChange={(event) => update("delivery_method", event.target.value)} className="admin-input">
              <option value="delivery">Delivery</option>
              <option value="pickup">Collection</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Source</label>
            <select value={form.source} onChange={(event) => update("source", event.target.value)} className="admin-input">
              <option value="whatsapp">WhatsApp</option>
              <option value="manual">Manual / in person</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Initial status</label>
            <select value={form.status} onChange={(event) => update("status", event.target.value)} className="admin-input">
              {ORDER_FLOW.map((item) => (
                <option key={item} value={item}>
                  {orderStatusLabel(item)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Delivery fee override (TZS)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.delivery_fee}
              onChange={(event) => update("delivery_fee", event.target.value)}
              className="admin-input"
              placeholder="Leave blank for business default"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Address / landmark</label>
            <input value={form.delivery_address} onChange={(event) => update("delivery_address", event.target.value)} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Customer notes</label>
            <textarea value={form.notes} onChange={(event) => update("notes", event.target.value)} className="admin-input min-h-20" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="admin-label mb-0">Order items *</label>
            <button type="button" onClick={addLine} className="admin-btn-secondary px-3 py-1.5 text-[11px]">
              <Plus className="h-3.5 w-3.5" />
              Add item
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {lines.map((line) => {
              const product = productById.get(Number(line.product_id));
              const min = product ? getMinimumWholesale(product) : 1;
              return (
                <div key={line.key} className="rounded-xl border border-stone-200 p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      value={line.product_id}
                      onChange={(event) => {
                        const nextProduct = productById.get(Number(event.target.value));
                        updateLine(line.key, {
                          product_id: event.target.value,
                          quantity:
                            line.purchase_type === "wholesale" && nextProduct
                              ? String(getMinimumWholesale(nextProduct))
                              : line.quantity,
                        });
                      }}
                      className="admin-input flex-1"
                      aria-label="Product"
                    >
                      <option value="">Select product</option>
                      {(products || []).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} — {formatMoney(item.retail_price)}/{item.unit}
                        </option>
                      ))}
                    </select>
                    <select
                      value={line.purchase_type}
                      onChange={(event) =>
                        updateLine(line.key, {
                          purchase_type: event.target.value as ManualLine["purchase_type"],
                          quantity:
                            event.target.value === "wholesale" && product
                              ? String(Math.max(Number(line.quantity) || 1, min))
                              : line.quantity,
                        })
                      }
                      className="admin-input sm:w-32"
                      aria-label="Purchase type"
                    >
                      <option value="retail">Retail</option>
                      <option value="wholesale" disabled={!product?.wholesale_enabled}>
                        Wholesale
                      </option>
                    </select>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={line.quantity}
                      onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                      className="admin-input sm:w-24"
                      aria-label="Quantity"
                    />
                    <span className="w-24 shrink-0 text-right text-xs font-bold text-forest-800">
                      {product ? formatMoney(getUnitPrice(product, line.purchase_type) * (Number(line.quantity) || 0)) : "—"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove line"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {line.purchase_type === "wholesale" && product && (
                    <p className="mt-2 text-[10px] font-medium text-amber-700">
                      Wholesale minimum: {min} {unitLabel(product.unit)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
