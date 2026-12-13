import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  ClipboardList,
  DollarSign,
  FolderTree,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Dashboard } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import {
  cn,
  formatDate,
  formatMoney,
  formatNumber,
  orderStatusClasses,
  orderStatusLabel,
  toNumber,
} from "@/lib/format";
import { AdminEmpty, AdminStatCard } from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SmartImage } from "@/components/ui/SmartImage";

const PIE_COLORS = ["#174D32", "#3E8E41", "#84b39a", "#D8C3A5", "#9d754c", "#559273"];

export function AdminDashboardPage() {
  const { language } = useLanguage();
  const { data, loading, error, refetch } = useFetch<Dashboard>("/admin/dashboard");

  useSEO({ title: "Dashboard", noIndex: true });

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-6 w-6 text-leaf-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="admin-card">
        <AdminEmpty
          title="The dashboard could not be loaded"
          message={error || "Please check the API connection and try again."}
          action={
            <button onClick={refetch} className="admin-btn-primary">
              Try again
            </button>
          }
        />
      </div>
    );
  }

  const trend = data.order_trend.map((point) => ({
    ...point,
    label: point.date.slice(5),
    salesValue: toNumber(point.sales),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-forest-900 px-5 py-5 text-white shadow-sm sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-earth-300">Business snapshot</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">Welcome back to the farm office.</h2>
          <p className="mt-1 text-xs text-forest-200">
            {data.orders_today > 0
              ? `${data.orders_today} order${data.orders_today === 1 ? "" : "s"} recorded today.`
              : "No orders recorded today yet."}
          </p>
        </div>
        <Link to="/admin/orders" className="admin-btn-primary shrink-0 bg-earth-300 text-forest-900 hover:bg-earth-200">
          Manage orders
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Estimated sales"
          value={formatMoney(data.estimated_sales)}
          hint="All orders except cancelled"
          icon={<DollarSign className="h-5 w-5" />}
          tone="leaf"
        />
        <AdminStatCard
          label="Total orders"
          value={data.total_orders}
          hint={`${data.pending_orders} pending confirmation`}
          icon={<ClipboardList className="h-5 w-5" />}
          tone="forest"
        />
        <AdminStatCard
          label="Customers"
          value={data.total_customers}
          hint="Unique customer records"
          icon={<Users className="h-5 w-5" />}
          tone="earth"
        />
        <AdminStatCard
          label="Active products"
          value={data.total_products}
          hint={`${data.total_categories} ${data.total_categories === 1 ? "category" : "categories"}`}
          icon={<Package className="h-5 w-5" />}
          tone="sky"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="admin-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-sans text-sm font-bold text-forest-900">Order trend</h3>
              <p className="text-[11px] text-stone-500">Sales recorded over the last 14 days</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-leaf-50 px-3 py-1 text-[10px] font-bold text-leaf-700">
              <TrendingUp className="h-3 w-3" />
              14 days
            </span>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 5, right: 5, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3E8E41" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3E8E41" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e3da" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#8a857e" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#8a857e" }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #e7e3da", fontSize: 12 }}
                  formatter={(value) => [formatMoney(Number(value)), "Sales"]}
                  labelFormatter={(label) => `Day ${label}`}
                />
                <Area type="monotone" dataKey="salesValue" stroke="#174D32" strokeWidth={2} fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="admin-card p-5">
          <h3 className="font-sans text-sm font-bold text-forest-900">Order statuses</h3>
          <p className="text-[11px] text-stone-500">All orders by current status</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.status_distribution} layout="vertical" margin={{ top: 0, right: 8, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efebe3" horizontal={false} />
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={110}
                  tick={{ fontSize: 10, fill: "#6b6560" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e3da", fontSize: 12 }} />
                <Bar dataKey="value" fill="#3E8E41" radius={[0, 6, 6, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="admin-card p-5">
          <h3 className="font-sans text-sm font-bold text-forest-900">Catalogue by category</h3>
          <p className="text-[11px] text-stone-500">Active products per category</p>
          {data.category_distribution.length === 0 ? (
            <p className="py-10 text-center text-xs text-stone-400">No categories yet.</p>
          ) : (
            <>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.category_distribution}
                      dataKey="value"
                      nameKey="label"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {data.category_distribution.map((entry, index) => (
                        <Cell key={entry.label} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e3da", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                {data.category_distribution.map((entry, index) => (
                  <li key={entry.label} className="flex items-center gap-1.5 text-[11px] text-stone-600">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                    />
                    <span className="truncate">{entry.label}</span>
                    <span className="ml-auto font-bold text-stone-500">{entry.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="admin-card p-5">
          <h3 className="font-sans text-sm font-bold text-forest-900">Top products</h3>
          <p className="text-[11px] text-stone-500">By sales value on non-cancelled orders</p>
          {data.top_products.length === 0 ? (
            <p className="py-10 text-center text-xs text-stone-400">No product sales recorded yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.top_products.map((item, index) => (
                <li key={item.name} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-50 text-[10px] font-bold text-forest-700">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-forest-900">{item.name}</p>
                    <p className="text-[10px] text-stone-400">{formatNumber(item.quantity)} units sold</p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-forest-800">{formatMoney(item.sales)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="admin-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-sans text-sm font-bold text-forest-900">Low stock</h3>
              <p className="text-[11px] text-stone-500">Products at or below threshold</p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          {data.low_stock_products.length === 0 ? (
            <p className="py-10 text-center text-xs text-stone-400">All tracked stock levels look healthy.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.low_stock_products.slice(0, 5).map((product) => (
                <li key={product.id} className="flex items-center gap-3 rounded-xl border border-stone-100 p-2">
                  <SmartImage
                    src={product.primary_image || product.images?.[0]?.image_url}
                    alt={product.name}
                    className="h-9 w-9 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-forest-900">{product.name}</p>
                    <p className="text-[10px] text-stone-400">
                      {formatNumber(product.stock_quantity)} {product.unit} left
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-700">Low</span>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/admin/inventory"
            className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold text-leaf-700 transition hover:text-leaf-800"
          >
            <Boxes className="h-3.5 w-3.5" />
            Open inventory
          </Link>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
          <div>
            <h3 className="font-sans text-sm font-bold text-forest-900">Recent orders</h3>
            <p className="text-[11px] text-stone-500">The latest customer activity</p>
          </div>
          <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-leaf-700">
            All orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {data.recent_orders.length === 0 ? (
          <AdminEmpty
            title="No orders yet"
            message="Website, WhatsApp and manual orders will appear here."
            action={
              <Link to="/admin/orders" className="admin-btn-primary">
                <ShoppingBag className="h-4 w-4" />
                Record an order
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Source</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className="font-mono text-[11px] font-bold text-forest-900">{order.reference}</span>
                    </td>
                    <td>
                      <p className="text-xs font-semibold text-forest-900">{order.customer?.full_name || "—"}</p>
                      <p className="text-[10px] text-stone-400">{order.customer?.phone}</p>
                    </td>
                    <td className="capitalize">{order.source}</td>
                    <td className="whitespace-nowrap font-bold text-forest-800">{formatMoney(order.total, order.currency)}</td>
                    <td>
                      <span className={cn("badge", orderStatusClasses(order.status))}>
                        {orderStatusLabel(order.status, language)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-[11px] text-stone-500">{formatDate(order.created_at, language)}</td>
                    <td className="text-right">
                      <Link
                        to={`/admin/orders?order=${order.id}`}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-leaf-700 hover:text-leaf-800"
                      >
                        View
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/admin/products/new" className="admin-btn-secondary">
          <Package className="h-4 w-4" />
          Add product
        </Link>
        <Link to="/admin/categories" className="admin-btn-secondary">
          <FolderTree className="h-4 w-4" />
          Manage categories
        </Link>
        <Link to="/admin/customers" className="admin-btn-secondary">
          <Users className="h-4 w-4" />
          Customers
        </Link>
      </div>
    </div>
  );
}
