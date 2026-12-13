import { useMemo, useState, type FormEvent } from "react";
import {
  BarChart3,
  Download,
  FileText,
  Loader2,
  Plus,
  ReceiptText,
  Trash2,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import type { ApiResponse, Expense, ExpenseCategory, Product, ReportSummary } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { useSettings } from "@/contexts/SettingsContext";
import { cn, formatDate, formatMoney, toNumber } from "@/lib/format";
import { AdminEmpty, AdminPagination, ConfirmDialog, Modal } from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";

type Tab = "expenses" | "reports";

export function AdminExpensesPage() {
  const [tab, setTab] = useState<Tab>("expenses");
  useSEO({ title: "Expenses & reports", noIndex: true });
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-sans text-base font-bold text-forest-900">Expenses & reports</h2>
        <p className="text-xs text-stone-500">Track farm costs from production to market and review profit reports.</p>
      </div>
      <div className="admin-card overflow-hidden">
        <div className="flex gap-1 border-b border-stone-200 bg-[#FAF8F2] p-2">
          <button type="button" onClick={() => setTab("expenses")} className={cn("inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold", tab === "expenses" ? "bg-white text-forest-900 shadow-sm" : "text-stone-500")}>
            <ReceiptText className="h-3.5 w-3.5" />Expenses
          </button>
          <button type="button" onClick={() => setTab("reports")} className={cn("inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold", tab === "reports" ? "bg-white text-forest-900 shadow-sm" : "text-stone-500")}>
            <BarChart3 className="h-3.5 w-3.5" />Reports
          </button>
        </div>
        {tab === "expenses" ? <ExpensesPanel /> : <ReportsPanel />}
      </div>
    </div>
  );
}

function ExpensesPanel() {
  const { success, error: toastError } = useToast();
  const { data: categories } = useFetch<ExpenseCategory[]>("/admin/expense-categories");
  const { data: products } = useFetch<Product[]>("/admin/products?per_page=100");
  const [page, setPage] = useState(1);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    category_id: "", product_id: "", title: "", description: "", amount: "", quantity: "",
    unit: "", vendor: "", payment_method: "cash", reference: "", receipt_url: "", expense_date: new Date().toISOString().slice(0, 10),
  });
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), per_page: "20" });
    if (categoryId) params.set("category_id", categoryId);
    if (search.trim()) params.set("search", search.trim());
    return `/admin/expenses?${params.toString()}`;
  }, [page, categoryId, search]);
  const { data: expenses, meta, loading, error, refetch } = useFetch<Expense[]>(query);

  const openCreate = () => {
    setForm({ category_id: "", product_id: "", title: "", description: "", amount: "", quantity: "", unit: "", vendor: "", payment_method: "cash", reference: "", receipt_url: "", expense_date: new Date().toISOString().slice(0, 10) });
    setFormError(null);
    setModalOpen(true);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.category_id || !form.title.trim() || Number(form.amount) <= 0) {
      setFormError("Category, title and a positive amount are required.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/admin/expenses", {
        category_id: Number(form.category_id), product_id: form.product_id ? Number(form.product_id) : null,
        title: form.title.trim(), description: form.description.trim(), amount: Number(form.amount),
        quantity: Number(form.quantity || 0), unit: form.unit.trim(), vendor: form.vendor.trim(),
        payment_method: form.payment_method, reference: form.reference.trim(), receipt_url: form.receipt_url.trim(),
        expense_date: form.expense_date,
      });
      success("Expense recorded.");
      setModalOpen(false);
      refetch();
    } catch (err) {
      setFormError(getApiError(err, "The expense could not be saved."));
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/admin/expenses/${deleting.id}`);
      success("Expense deleted.");
      setDeleting(null);
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The expense could not be deleted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-stone-200 p-4 sm:flex-row sm:items-center">
        <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search expenses…" className="admin-input flex-1" />
        <select value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }} className="admin-input sm:w-56">
          <option value="">All expense categories</option>
          {(categories || []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <button type="button" onClick={openCreate} className="admin-btn-primary"><Plus className="h-4 w-4" />Add expense</button>
      </div>
      {loading ? <div className="flex min-h-64 items-center justify-center"><Spinner className="h-5 w-5 text-leaf-600" /></div> : error ? <div className="p-4"><AdminEmpty title="Expenses could not be loaded" message={error} action={<button onClick={refetch} className="admin-btn-primary">Try again</button>} /></div> : (expenses || []).length === 0 ? <div className="p-4"><AdminEmpty title="No expenses yet" message="Record seeds, feed, labour, transport and all other farming costs." action={<button onClick={openCreate} className="admin-btn-primary"><Plus className="h-4 w-4" />Add expense</button>} /></div> : (
        <>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead><tr><th>Date</th><th>Expense</th><th>Category</th><th>Product</th><th>Amount</th><th /></tr></thead>
              <tbody>{expenses?.map((expense) => (
                <tr key={expense.id}>
                  <td className="whitespace-nowrap">{formatDate(expense.expense_date)}</td>
                  <td><p className="font-bold text-forest-900">{expense.title}</p><p className="text-[10px] text-stone-400">{expense.vendor || "No vendor"}{expense.reference ? ` · ${expense.reference}` : ""}</p></td>
                  <td><span className="badge bg-stone-100 text-stone-700">{expense.category?.name || "Uncategorised"}</span></td>
                  <td>{expense.product?.name || "—"}</td>
                  <td className="whitespace-nowrap font-bold text-rose-700">{formatMoney(expense.amount)}</td>
                  <td className="text-right"><button type="button" onClick={() => setDeleting(expense)} className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${expense.title}`}><Trash2 className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <AdminPagination meta={meta} onPage={setPage} />
        </>
      )}
      <Modal open={modalOpen} title="Record expense" onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={submit} className="space-y-4">
          {formError && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{formError}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="admin-label">Category *</label><select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="admin-input"><option value="">Select category</option>{categories?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
            <div><label className="admin-label">Related product</label><select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="admin-input"><option value="">General / farm expense</option>{products?.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="admin-label">Expense title *</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="admin-input" placeholder="Seed purchase, chicken feed, transport…" /></div>
            <div><label className="admin-label">Amount *</label><input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="admin-input" /></div>
            <div><label className="admin-label">Expense date *</label><input type="date" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="admin-input" /></div>
            <div><label className="admin-label">Quantity</label><input type="number" min="0" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="admin-input" /></div>
            <div><label className="admin-label">Unit</label><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="admin-input" placeholder="kg, litres, bags, trips…" /></div>
            <div><label className="admin-label">Vendor / supplier</label><input value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} className="admin-input" /></div>
            <div><label className="admin-label">Payment method</label><select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="admin-input"><option value="cash">Cash</option><option value="bank">Bank</option><option value="mobile_money">Mobile money</option><option value="credit">Credit</option></select></div>
            <div><label className="admin-label">Reference</label><input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="admin-input" /></div>
            <div><label className="admin-label">Receipt / invoice URL</label><input value={form.receipt_url} onChange={(e) => setForm({ ...form, receipt_url: e.target.value })} className="admin-input" placeholder="https://…" /></div>
            <div className="sm:col-span-2"><label className="admin-label">Description</label><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="admin-input min-h-24" /></div>
          </div>
          <div className="flex justify-end gap-2 border-t border-stone-200 pt-4"><button type="button" onClick={() => setModalOpen(false)} className="admin-btn-secondary">Cancel</button><button type="submit" disabled={saving} className="admin-btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <WalletCards className="h-4 w-4" />}Save expense</button></div>
        </form>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title="Delete expense?" message={deleting ? `This will remove "${deleting.title}" from reports.` : ""} confirmLabel="Delete" busy={busy} onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
}

function ReportsPanel() {
  const { settings } = useSettings();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return `/admin/reports${params.size ? `?${params.toString()}` : ""}`;
  }, [from, to]);
  const { data: report, loading, error, refetch } = useFetch<ReportSummary>(query);
  const exportCsv = () => {
    if (!report) return;
    const rows = [["Report period", from || "All time", to || "Today"], ["Sales", String(toNumber(report.sales))], ["Expenses", String(toNumber(report.expenses))], ["Net profit", String(toNumber(report.net_profit))], [], ["Expense category", "Amount"], ...report.category_totals.map((item) => [item.name, String(toNumber(item.amount))])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    if (!url) return;
    const link = document.createElement("a"); link.href = url; link.download = "senga-farm-report.csv"; link.click(); URL.revokeObjectURL(url);
  };
  const exportPdf = async () => {
    if (!report) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const periodStart = from || "Beginning";
    const periodEnd = to || new Date().toISOString().slice(0, 10);
    let logoAdded = false;

    try {
      const response = await fetch("/logo.svg");
      if (response.ok) {
        const svg = await response.text();
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("Logo could not be loaded."));
          image.src = url;
        });
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 176;
        const context = canvas.getContext("2d");
        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          doc.addImage(canvas.toDataURL("image/png"), "PNG", 14, 10, 66, 18);
          logoAdded = true;
        }
        URL.revokeObjectURL(url);
      }
    } catch {
      logoAdded = false;
    }

    if (!logoAdded) {
      doc.setFillColor(23, 77, 50);
      doc.roundedRect(14, 10, 14, 14, 3, 3, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("SFF", 21, 19, { align: "center" });
      doc.setTextColor(23, 77, 50);
      doc.setFontSize(16);
      doc.text("SENGA FRESH FARM", 32, 18);
    }

    doc.setTextColor(62, 142, 65);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("FINANCIAL & EXPENSE REPORT", pageWidth - 14, 15, { align: "right" });
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Period: ${periodStart}  to  ${periodEnd}`, pageWidth - 14, 21, { align: "right" });
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 14, 25, { align: "right" });

    doc.setDrawColor(216, 195, 165);
    doc.line(14, 31, pageWidth - 14, 31);
    doc.setTextColor(23, 77, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(settings.business_name || "SENGA FRESH FARM", 14, 38);
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const details = [
      settings.location,
      settings.phone ? `Phone: ${settings.phone}` : "",
      settings.email ? `Email: ${settings.email}` : "",
    ].filter(Boolean).join("  |  ");
    doc.text(details, 14, 43);

    const summary = [
      { label: "Sales", value: formatMoney(report.sales), color: [62, 142, 65] as [number, number, number] },
      { label: "Expenses", value: formatMoney(report.expenses), color: [190, 24, 93] as [number, number, number] },
      { label: "Net profit", value: formatMoney(report.net_profit), color: [23, 77, 50] as [number, number, number] },
      { label: "Orders", value: String(report.order_count), color: [71, 85, 105] as [number, number, number] },
    ];
    let y = 51;
    summary.forEach((item, index) => {
      const x = 14 + index * 45.5;
      doc.setFillColor(248, 245, 238);
      doc.roundedRect(x, y, 41.5, 25, 3, 3, "F");
      doc.setDrawColor(231, 229, 228);
      doc.roundedRect(x, y, 41.5, 25, 3, 3, "S");
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.text(item.label.toUpperCase(), x + 4, y + 7);
      doc.setTextColor(...item.color);
      doc.setFontSize(10);
      doc.text(doc.splitTextToSize(item.value, 33), x + 4, y + 16);
    });

    y = 85;
    doc.setTextColor(23, 77, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Expenses by category", 14, y);
    y += 7;
    if (report.category_totals.length === 0) {
      doc.setTextColor(120, 113, 108);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("No expenses recorded in this period.", 14, y);
    } else {
      report.category_totals.forEach((item) => {
        doc.setTextColor(68, 64, 60);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(item.name, 14, y);
        doc.setFont("helvetica", "bold");
        doc.text(formatMoney(item.amount), pageWidth - 14, y, { align: "right" });
        y += 7;
      });
    }

    y += 6;
    doc.setTextColor(23, 77, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Expense trend", 14, y);
    y += 7;
    if (report.expense_trend.length === 0) {
      doc.setTextColor(120, 113, 108);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("No expense trend available for this period.", 14, y);
    } else {
      report.expense_trend.forEach((item) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setTextColor(68, 64, 60);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(item.date.slice(0, 10), 14, y);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(190, 24, 93);
        doc.text(formatMoney(item.amount), pageWidth - 14, y, { align: "right" });
        y += 6;
      });
    }

    const footerPageCount = doc.getNumberOfPages();
    for (let page = 1; page <= footerPageCount; page += 1) {
      doc.setPage(page);
      doc.setDrawColor(231, 229, 228);
      doc.line(14, 285, pageWidth - 14, 285);
      doc.setTextColor(120, 113, 108);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.text("SENGA FRESH FARM — Confidential business report", 14, 290);
      doc.text(`Page ${page} of ${footerPageCount}`, pageWidth - 14, 290, { align: "right" });
    }

    doc.setProperties({
      title: "SENGA FRESH FARM Financial Report",
      subject: "Sales, expenses and net profit report",
      author: settings.business_name || "SENGA FRESH FARM",
    });
    const pdfBlob = doc.output("blob");
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `senga-farm-report-${periodStart}-${periodEnd}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  if (loading) return <div className="flex min-h-64 items-center justify-center"><Spinner className="h-5 w-5 text-leaf-600" /></div>;
  if (error || !report) return <div className="p-4"><AdminEmpty title="Report could not be loaded" message={error || undefined} action={<button onClick={refetch} className="admin-btn-primary">Try again</button>} /></div>;
  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1"><label className="admin-label">From</label><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="admin-input" /></div>
        <div className="flex-1"><label className="admin-label">To</label><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="admin-input" /></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportCsv} className="admin-btn-secondary"><Download className="h-4 w-4" />Export CSV</button>
          <button type="button" onClick={exportPdf} className="admin-btn-primary"><FileText className="h-4 w-4" />Export PDF</button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[{label:"Sales",value:formatMoney(report.sales),icon:TrendingUp,tone:"text-leaf-700"},{label:"Expenses",value:formatMoney(report.expenses),icon:TrendingDown,tone:"text-rose-700"},{label:"Net profit",value:formatMoney(report.net_profit),icon:WalletCards,tone:toNumber(report.net_profit)>=0?"text-forest-800":"text-rose-700"},{label:"Orders",value:String(report.order_count),icon:BarChart3,tone:"text-stone-700"}].map(({label,value,icon:Icon,tone}) => <div key={label} className="rounded-2xl border border-stone-200 p-4"><div className="flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</p><Icon className={cn("h-4 w-4",tone)} /></div><p className={cn("mt-2 font-display text-2xl font-semibold",tone)}>{value}</p></div>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 p-4"><h3 className="text-sm font-bold text-forest-900">Expenses by category</h3>{report.category_totals.length === 0 ? <p className="py-10 text-center text-xs text-stone-400">No expenses in this period.</p> : <div className="mt-4 space-y-3">{report.category_totals.map((item) => {const total=toNumber(report.expenses);const amount=toNumber(item.amount);const width=total>0?(amount/total)*100:0;return <div key={item.category_id}><div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-stone-700">{item.name}</span><span className="font-bold text-stone-600">{formatMoney(item.amount)}</span></div><div className="h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full" style={{width:`${width}%`,background:item.color||"#174D32"}} /></div></div>;})}</div>}</div>
        <div className="rounded-2xl border border-stone-200 p-4"><h3 className="text-sm font-bold text-forest-900">Expense trend</h3>{report.expense_trend.length === 0 ? <p className="py-10 text-center text-xs text-stone-400">No expense trend for this period.</p> : <div className="mt-4 space-y-2">{report.expense_trend.map((item) => <div key={item.date} className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-xs"><span className="text-stone-500">{item.date}</span><span className="font-bold text-rose-700">{formatMoney(item.amount)}</span></div>)}</div>}</div>
      </div>
    </div>
  );
}
