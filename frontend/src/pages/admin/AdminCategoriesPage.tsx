import { useEffect, useState, type FormEvent } from "react";
import { Edit3, FolderTree, Loader2, Plus, Trash2 } from "lucide-react";
import type { ApiResponse, Category } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { cn, slugify } from "@/lib/format";
import {
  AdminEmpty,
  ConfirmDialog,
  ImageUploader,
  Modal,
  Toggle,
} from "@/components/admin/AdminUI";
import { SmartImage } from "@/components/ui/SmartImage";
import { Spinner } from "@/components/ui/Feedback";

interface CategoryForm {
  name: string;
  name_sw: string;
  slug: string;
  description: string;
  description_sw: string;
  image_url: string;
  is_active: boolean;
  sort_order: string;
}

const emptyForm: CategoryForm = {
  name: "",
  name_sw: "",
  slug: "",
  description: "",
  description_sw: "",
  image_url: "",
  is_active: true,
  sort_order: "0",
};

export function AdminCategoriesPage() {
  const { success, error: toastError } = useToast();
  const { data: categories, loading, error, refetch } = useFetch<Category[]>("/admin/categories");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  useSEO({ title: "Categories", noIndex: true });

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

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({
      name: category.name,
      name_sw: category.name_sw || "",
      slug: category.slug,
      description: category.description || "",
      description_sw: category.description_sw || "",
      image_url: category.image_url || "",
      is_active: category.is_active,
      sort_order: String(category.sort_order ?? 0),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const update = <K extends keyof CategoryForm>(key: K, value: CategoryForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setFormError("Category name is required.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const payload = {
      name: form.name.trim(),
      name_sw: form.name_sw.trim(),
      slug: form.slug.trim() || slugify(form.name),
      description: form.description.trim(),
      description_sw: form.description_sw.trim(),
      image_url: form.image_url.trim(),
      is_active: form.is_active,
      sort_order: Number(form.sort_order || 0),
    };
    try {
      if (editing) {
        await api.put<ApiResponse<Category>>(`/admin/categories/${editing.id}`, payload);
        success("Category updated.");
      } else {
        await api.post<ApiResponse<Category>>("/admin/categories", payload);
        success("Category created.");
      }
      setModalOpen(false);
      refetch();
    } catch (err) {
      setFormError(getApiError(err, "The category could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/admin/categories/${deleting.id}`);
      success("Category deleted.");
      setDeleting(null);
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The category could not be deleted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Categories</h2>
          <p className="text-xs text-stone-500">Group products for navigation, filters and the home page.</p>
        </div>
        <button type="button" onClick={openCreate} className="admin-btn-primary">
          <Plus className="h-4 w-4" />
          Add category
        </button>
      </div>

      {loading ? (
        <div className="admin-card flex min-h-56 items-center justify-center">
          <Spinner className="h-5 w-5 text-leaf-600" />
        </div>
      ) : error ? (
        <div className="admin-card">
          <AdminEmpty
            title="Categories could not be loaded"
            message={error}
            action={
              <button onClick={refetch} className="admin-btn-primary">
                Try again
              </button>
            }
          />
        </div>
      ) : (categories || []).length === 0 ? (
        <div className="admin-card">
          <AdminEmpty
            title="No categories yet"
            message="Create a category before adding products."
            action={
              <button onClick={openCreate} className="admin-btn-primary">
                <Plus className="h-4 w-4" />
                Add category
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(categories || []).map((category) => (
            <article key={category.id} className="admin-card overflow-hidden">
              <SmartImage src={category.image_url} alt={category.name} className="aspect-[16/8]" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-leaf-600">{category.slug}</p>
                    <h3 className="mt-1 font-sans text-sm font-bold text-forest-900">{category.name}</h3>
                    {category.name_sw && <p className="text-[11px] text-stone-400">{category.name_sw}</p>}
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                      category.is_active ? "bg-leaf-50 text-leaf-700" : "bg-stone-100 text-stone-500",
                    )}
                  >
                    {category.is_active ? "Active" : "Hidden"}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 min-h-8 text-[11px] leading-4 text-stone-500">
                  {category.description || "No description provided."}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500">
                    <FolderTree className="h-3.5 w-3.5 text-leaf-600" />
                    {category.product_count} {category.product_count === 1 ? "product" : "products"} · order{" "}
                    {category.sort_order}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-forest-50 hover:text-forest-700"
                      aria-label={`Edit ${category.name}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(category)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit category" : "Add category"}
        subtitle="Categories are shown in the store navigation and product filters."
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="admin-btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="category-form" className="admin-btn-primary" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
            </button>
          </div>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label">Name *</label>
              <input value={form.name} onChange={(event) => update("name", event.target.value)} className="admin-input" required />
            </div>
            <div>
              <label className="admin-label">Swahili name</label>
              <input value={form.name_sw} onChange={(event) => update("name_sw", event.target.value)} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Slug</label>
              <div className="flex gap-2">
                <input value={form.slug} onChange={(event) => update("slug", event.target.value)} className="admin-input" placeholder="auto-generated" />
                <button type="button" onClick={() => update("slug", slugify(form.name))} className="admin-btn-secondary shrink-0 px-3 text-[11px]">
                  Generate
                </button>
              </div>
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
            <label className="admin-label">Description</label>
            <textarea
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              className="admin-input min-h-20"
            />
          </div>
          <div>
            <label className="admin-label">Description (Swahili)</label>
            <textarea
              value={form.description_sw}
              onChange={(event) => update("description_sw", event.target.value)}
              className="admin-input min-h-20"
            />
          </div>
          <ImageUploader value={form.image_url} onChange={(value) => update("image_url", value)} label="Category image" />
          <Toggle
            checked={form.is_active}
            onChange={(value) => update("is_active", value)}
            label="Active category"
            hint="Inactive categories are hidden from the public site."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete category"
        message={`Delete “${deleting?.name}”? Categories that still contain products cannot be deleted until those products are moved or removed.`}
        confirmLabel="Delete category"
        busy={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
