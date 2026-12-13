import { useEffect, useState, type FormEvent } from "react";
import { Edit3, Loader2, MessageSquareQuote, Plus, Star, Trash2 } from "lucide-react";
import type { ApiResponse, Testimonial } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { cn, formatDateTime } from "@/lib/format";
import {
  AdminEmpty,
  ConfirmDialog,
  Modal,
  Toggle,
} from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";

interface TestimonialForm {
  customer_name: string;
  location: string;
  quote: string;
  quote_sw: string;
  rating: string;
  is_published: boolean;
  sort_order: string;
}

const emptyForm: TestimonialForm = {
  customer_name: "",
  location: "",
  quote: "",
  quote_sw: "",
  rating: "5",
  is_published: false,
  sort_order: "0",
};

export function AdminTestimonialsPage() {
  const { success, error: toastError } = useToast();
  const { data: testimonials, loading, error, refetch } = useFetch<Testimonial[]>("/admin/testimonials");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [form, setForm] = useState<TestimonialForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Testimonial | null>(null);
  const [busy, setBusy] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useSEO({ title: "Testimonials", noIndex: true });

  useEffect(() => {
    if (!modalOpen) {
      setEditing(null);
      setForm(emptyForm);
      setFormError(null);
    }
  }, [modalOpen]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: Testimonial) => {
    setEditing(item);
    setForm({
      customer_name: item.customer_name,
      location: item.location || "",
      quote: item.quote,
      quote_sw: item.quote_sw || "",
      rating: String(item.rating),
      is_published: item.is_published,
      sort_order: String(item.sort_order ?? 0),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const update = <K extends keyof TestimonialForm>(key: K, value: TestimonialForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.customer_name.trim() || !form.quote.trim()) {
      setFormError("A customer name and testimonial text are required.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const payload = {
      customer_name: form.customer_name.trim(),
      location: form.location.trim(),
      quote: form.quote.trim(),
      quote_sw: form.quote_sw.trim(),
      rating: Number(form.rating || 5),
      is_published: form.is_published,
      sort_order: Number(form.sort_order || 0),
    };
    try {
      if (editing) {
        await api.put<ApiResponse<Testimonial>>(`/admin/testimonials/${editing.id}`, payload);
        success("Testimonial updated.");
      } else {
        await api.post<ApiResponse<Testimonial>>("/admin/testimonials", payload);
        success("Testimonial created.");
      }
      setModalOpen(false);
      refetch();
    } catch (err) {
      setFormError(getApiError(err, "The testimonial could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item: Testimonial) => {
    setTogglingId(item.id);
    try {
      await api.put(`/admin/testimonials/${item.id}`, {
        customer_name: item.customer_name,
        location: item.location,
        quote: item.quote,
        quote_sw: item.quote_sw,
        rating: item.rating,
        is_published: !item.is_published,
        sort_order: item.sort_order,
      });
      success(item.is_published ? "Testimonial hidden from the website." : "Testimonial published.");
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The testimonial could not be updated."));
    } finally {
      setTogglingId(null);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/admin/testimonials/${deleting.id}`);
      success("Testimonial deleted.");
      setDeleting(null);
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The testimonial could not be deleted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Testimonials</h2>
          <p className="text-xs text-stone-500">
            Publish genuine customer feedback with permission. Only published entries appear on the public site.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="admin-btn-primary">
          <Plus className="h-4 w-4" />
          Add testimonial
        </button>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-earth-200 bg-earth-50 px-4 py-3 text-[11px] leading-5 text-earth-800">
        <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Do not invent testimonials. Add only feedback a real customer has given and agreed to have shown publicly.
          The starter database intentionally contains none.
        </p>
      </div>

      {loading ? (
        <div className="admin-card flex min-h-56 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error ? (
        <div className="admin-card">
          <AdminEmpty
            title="Testimonials could not be loaded"
            message={error}
            action={
              <button onClick={refetch} className="admin-btn-primary">
                Try again
              </button>
            }
          />
        </div>
      ) : (testimonials || []).length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            title="No testimonials yet"
            message="When customers share feedback that they are happy to have published, add it here."
            action={
              <button onClick={openCreate} className="admin-btn-primary">
                <Plus className="h-4 w-4" />
                Add testimonial
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {(testimonials || []).map((item) => (
            <article key={item.id} className="admin-card flex flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        className={cn(
                          "h-3 w-3",
                          index < item.rating ? "fill-amber-400 text-amber-400" : "text-stone-200",
                        )}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-forest-900">{item.customer_name}</p>
                  <p className="text-[11px] text-stone-400">{item.location || "Location not provided"}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                    item.is_published ? "bg-leaf-50 text-leaf-700" : "bg-stone-100 text-stone-500",
                  )}
                >
                  {item.is_published ? "Published" : "Draft"}
                </span>
              </div>
              <blockquote className="mt-3 flex-1 border-l-2 border-leaf-200 pl-3 text-[12px] leading-6 text-stone-600">
                {item.quote}
              </blockquote>
              {item.quote_sw && (
                <p className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-[11px] leading-5 text-stone-500">
                  <span className="font-bold text-stone-600">Swahili:</span> {item.quote_sw}
                </p>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <span className="text-[10px] text-stone-400">
                  Sort {item.sort_order} · {formatDateTime(item.created_at)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => togglePublished(item)}
                    disabled={togglingId === item.id}
                    className="admin-btn-secondary px-2.5 py-1.5 text-[10px]"
                  >
                    {togglingId === item.id && <Loader2 className="h-3 w-3 animate-spin" />}
                    {item.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-forest-50 hover:text-forest-700"
                    aria-label={`Edit testimonial from ${item.customer_name}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(item)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete testimonial from ${item.customer_name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit testimonial" : "Add testimonial"}
        subtitle="Keep the customer's wording faithful. Add Swahili text only if they gave it or approved a translation."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="admin-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="testimonial-form" className="admin-btn-primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : editing ? "Save changes" : "Add testimonial"}
            </button>
          </div>
        }
      >
        <form id="testimonial-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-5 text-rose-800">
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label">Customer name *</label>
              <input
                value={form.customer_name}
                onChange={(event) => update("customer_name", event.target.value)}
                className="admin-input"
                maxLength={150}
                required
              />
            </div>
            <div>
              <label className="admin-label">Location</label>
              <input
                value={form.location}
                onChange={(event) => update("location", event.target.value)}
                className="admin-input"
                placeholder="e.g. Dodoma"
                maxLength={150}
              />
            </div>
            <div>
              <label className="admin-label">Rating</label>
              <select
                value={form.rating}
                onChange={(event) => update("rating", event.target.value)}
                className="admin-input"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} star{value === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Sort order</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(event) => update("sort_order", event.target.value)}
                className="admin-input"
              />
            </div>
          </div>
          <div>
            <label className="admin-label">Testimonial (English) *</label>
            <textarea
              value={form.quote}
              onChange={(event) => update("quote", event.target.value)}
              className="admin-input min-h-24"
              maxLength={2000}
              required
            />
          </div>
          <div>
            <label className="admin-label">Testimonial (Swahili)</label>
            <textarea
              value={form.quote_sw}
              onChange={(event) => update("quote_sw", event.target.value)}
              className="admin-input min-h-24"
              maxLength={2000}
            />
          </div>
          <Toggle
            checked={form.is_published}
            onChange={(value) => update("is_published", value)}
            label="Publish on the website"
            hint="Only publish feedback you have permission to show publicly."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete testimonial"
        message={`Delete the testimonial from “${deleting?.customer_name}”? This cannot be undone.`}
        confirmLabel="Delete testimonial"
        busy={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
