import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  MessageCircle,
  Phone,
  ShoppingBag,
  User,
  Users,
} from "lucide-react";
import type { Customer, Order } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import {
  cn,
  formatDateTime,
  formatMoney,
  orderStatusClasses,
  orderStatusLabel,
  purchaseTypeLabel,
} from "@/lib/format";
import {
  AdminEmpty,
  AdminPagination,
  AdminSearch,
  Modal,
} from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";

function whatsappLink(phone: string) {
  const digits = (phone || "").replace(/\D/g, "");
  const international = digits.startsWith("0")
    ? `255${digits.slice(1)}`
    : digits.startsWith("255")
      ? digits
      : digits;
  return `https://wa.me/${international}`;
}

export function AdminCustomersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useSEO({ title: "Customers", noIndex: true });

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
    return `/admin/customers?${params.toString()}`;
  }, [page, search]);

  const { data: customers, meta, loading, error, refetch } = useFetch<Customer[]>(query);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Customers</h2>
          <p className="text-xs text-stone-500">
            Everyone who has placed a website, WhatsApp or recorded order. Open a customer to see their history.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-600">
          <Users className="h-4 w-4 text-leaf-600" />
          {meta?.total ?? 0} customer{meta?.total === 1 ? "" : "s"}
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="border-b border-stone-200 p-4">
          <AdminSearch
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search by name, phone, email or location…"
          />
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Spinner className="h-5 w-5 text-leaf-600" />
          </div>
        ) : error ? (
          <AdminEmpty
            title="Customers could not be loaded"
            message={error}
            action={
              <button onClick={refetch} className="admin-btn-primary">
                Try again
              </button>
            }
          />
        ) : (customers || []).length === 0 ? (
          <AdminEmpty
            title={search ? "No matching customers" : "No customers yet"}
            message={
              search
                ? "Try a different name, phone number or location."
                : "Customers are created automatically when an order is placed or recorded."
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>Location</th>
                    <th>Joined</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(customers || []).map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-50 text-xs font-bold text-forest-700">
                            {(customer.full_name || "?").charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-forest-900">{customer.full_name}</p>
                            <p className="text-[10px] text-stone-400">Customer #{customer.id}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="text-xs font-semibold text-stone-700">{customer.phone}</p>
                        {customer.email && <p className="text-[10px] text-stone-400">{customer.email}</p>}
                      </td>
                      <td className="max-w-[220px]">
                        <p className="truncate text-[11px] text-stone-600">{customer.location || "—"}</p>
                        {customer.address && <p className="truncate text-[10px] text-stone-400">{customer.address}</p>}
                      </td>
                      <td className="whitespace-nowrap text-[11px] text-stone-500">
                        {formatDateTime(customer.created_at)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedId(customer.id)}
                          className="text-[10px] font-bold text-leaf-700 hover:text-leaf-800"
                        >
                          View history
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

      <CustomerDetailModal customerId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function CustomerDetailModal({
  customerId,
  onClose,
}: {
  customerId: number | null;
  onClose: () => void;
}) {
  const { data: customer, loading, error } = useFetch<Customer>(
    customerId ? `/admin/customers/${customerId}` : null,
  );

  const orders = customer?.orders || [];
  const delivered = orders.filter((order) => order.status === "delivered");
  const value = delivered.reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <Modal
      open={Boolean(customerId)}
      onClose={onClose}
      title="Customer history"
      subtitle={customer ? `Customer #${customer.id} · joined ${formatDateTime(customer.created_at)}` : undefined}
      size="lg"
    >
      {loading ? (
        <div className="flex min-h-56 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error || !customer ? (
        <AdminEmpty title="Customer could not be loaded" message={error || undefined} />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-stone-200 p-4 sm:col-span-2">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                <User className="h-3.5 w-3.5" />
                Profile
              </p>
              <p className="mt-2 text-base font-bold text-forest-900">{customer.full_name}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                <a href={`tel:${customer.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-leaf-700">
                  <Phone className="h-3 w-3" />
                  {customer.phone}
                </a>
                {customer.email && <span>{customer.email}</span>}
                {customer.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 text-stone-400" />
                    {customer.location}
                    {customer.address ? ` · ${customer.address}` : ""}
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`tel:${customer.phone}`} className="admin-btn-secondary">
                  <Phone className="h-3.5 w-3.5" />
                  Call
                </a>
                <a
                  href={whatsappLink(customer.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn-primary"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-stone-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Orders</p>
                <p className="mt-1 font-display text-2xl font-semibold text-forest-900">{orders.length}</p>
              </div>
              <div className="rounded-xl border border-stone-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Delivered value</p>
                <p className="mt-1 text-sm font-bold text-forest-800">{formatMoney(value)}</p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-stone-200">
            <div className="border-b border-stone-200 bg-[#F7F5F0] px-4 py-3">
              <h3 className="flex items-center gap-2 text-xs font-bold text-forest-900">
                <ShoppingBag className="h-4 w-4 text-leaf-600" />
                Order history
              </h3>
            </div>
            {orders.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-stone-500">
                This customer has no orders on record.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order: Order) => (
                      <tr key={order.id}>
                        <td>
                          <Link
                            to={`/admin/orders?order=${order.id}`}
                            className="font-mono text-[11px] font-bold text-forest-900 hover:text-leaf-700"
                          >
                            {order.reference}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap text-[11px] text-stone-500">
                          {formatDateTime(order.created_at)}
                        </td>
                        <td className="text-[11px]">{purchaseTypeLabel(order.purchase_type)}</td>
                        <td className="whitespace-nowrap text-xs font-bold text-forest-800">
                          {formatMoney(order.total, order.currency)}
                        </td>
                        <td>
                          <span className={cn("badge", orderStatusClasses(order.status))}>
                            {orderStatusLabel(order.status)}
                          </span>
                        </td>
                        <td className="text-right">
                          <Link
                            to={`/admin/orders?order=${order.id}`}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-leaf-700 hover:text-leaf-800"
                          >
                            <CalendarDays className="h-3 w-3" />
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
