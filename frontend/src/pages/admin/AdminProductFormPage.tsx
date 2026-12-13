import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ImagePlus,
  Loader2,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import type { ApiResponse, Category, Product } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { cn, slugify, toNumber } from "@/lib/format";
import { ImageUploader, Toggle } from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";

interface ImageRow {
  image_url: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

interface FormState {
  category_id: string;
  name: string;
  name_sw: string;
  slug: string;
  sku: string;
  short_description: string;
  description: string;
  description_sw: string;
  product_type: "produce" | "livestock";
  retail_price: string;
  wholesale_price: string;
  wholesale_enabled: boolean;
  min_wholesale_qty: string;
  unit: string;
  stock_quantity: string;
  low_stock_threshold: string;
  is_active: boolean;
  is_featured: boolean;
  breed: string;
  age_months: string;
  gender: string;
  weight_kg: string;
  health_info: string;
  harvest_info: string;
  produce_type: string;
}

const emptyForm: FormState = {
  category_id: "",
  name: "",
  name_sw: "",
  slug: "",
  sku: "",
  short_description: "",
  description: "",
  description_sw: "",
  product_type: "produce",
  retail_price: "",
  wholesale_price: "",
  wholesale_enabled: false,
  min_wholesale_qty: "0",
  unit: "kg",
  stock_quantity: "0",
  low_stock_threshold: "0",
  is_active: true,
  is_featured: false,
  breed: "",
  age_months: "",
  gender: "",
  weight_kg: "",
  health_info: "",
  harvest_info: "",
  produce_type: "",
};

export function AdminProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { data: categories } = useFetch<Category[]>("/admin/categories");
  const { data: product, loading: productLoading, error: productError } = useFetch<Product>(
    editing ? `/admin/products/${id}` : null,
  );

  const [form, setForm] = useState<FormState>(emptyForm);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(!editing);

  useSEO({ title: editing ? "Edit product" : "Add product", noIndex: true });

  useEffect(() => {
    if (!product) return;
    setForm({
      category_id: String(product.category_id || ""),
      name: product.name || "",
      name_sw: product.name_sw || "",
      slug: product.slug || "",
      sku: product.sku || "",
      short_description: product.short_description || "",
      description: product.description || "",
      description_sw: product.description_sw || "",
      product_type: product.product_type === "livestock" ? "livestock" : "produce",
      retail_price: product.retail_price != null ? String(toNumber(product.retail_price)) : "",
      wholesale_price: product.wholesale_price != null ? String(toNumber(product.wholesale_price)) : "",
      wholesale_enabled: Boolean(product.wholesale_enabled),
      min_wholesale_qty: String(toNumber(product.min_wholesale_qty)),
      unit: product.unit || "kg",
      stock_quantity: String(toNumber(product.stock_quantity)),
      low_stock_threshold: String(toNumber(product.low_stock_threshold)),
      is_active: Boolean(product.is_active),
      is_featured: Boolean(product.is_featured),
      breed: product.breed || "",
      age_months: product.age_months != null ? String(product.age_months) : "",
      gender: product.gender || "",
      weight_kg: product.weight_kg != null ? String(toNumber(product.weight_kg)) : "",
      health_info: product.health_info || "",
      harvest_info: product.harvest_info || "",
      produce_type: product.produce_type || "",
    });
    setImages(
      (product.images || []).map((image, index) => ({
        image_url: image.image_url,
        alt_text: image.alt_text || "",
        is_primary: Boolean(image.is_primary) || index === 0,
        sort_order: image.sort_order ?? index,
      })),
    );
    setLoaded(true);
  }, [product]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const updateImage = (index: number, patch: Partial<ImageRow>) => {
    setImages((current) => current.map((image, i) => (i === index ? { ...image, ...patch } : image)));
  };

  const setPrimary = (index: number) => {
    setImages((current) => current.map((image, i) => ({ ...image, is_primary: i === index })));
  };

  const removeImage = (index: number) => {
    setImages((current) => {
      const next = current.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((image) => image.is_primary)) next[0].is_primary = true;
      return next;
    });
  };

  const addImage = () => {
    setImages((current) => [
      ...current,
      { image_url: "", alt_text: form.name, is_primary: current.length === 0, sort_order: current.length },
    ]);
  };

  const headline = useMemo(() => (editing ? "Save product" : "Create product"), [editing]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!form.name.trim()) {
      setError("Enter the product name.");
      return;
    }
    if (!form.category_id) {
      setError("Select a category.");
      return;
    }
    if (form.retail_price === "" || Number(form.retail_price) < 0) {
      setError("Enter a valid retail price.");
      return;
    }
    if (form.wholesale_enabled) {
      if (form.wholesale_price === "" || Number(form.wholesale_price) < 0) {
        setError("Enter a valid wholesale price or switch wholesale sales off.");
        return;
      }
      if (Number(form.min_wholesale_qty) <= 0) {
        setError("Wholesale minimum quantity must be greater than zero.");
        return;
      }
    }

    const payload = {
      category_id: Number(form.category_id),
      name: form.name.trim(),
      name_sw: form.name_sw.trim(),
      slug: form.slug.trim(),
      sku: form.sku.trim(),
      short_description: form.short_description.trim(),
      description: form.description.trim(),
      description_sw: form.description_sw.trim(),
      product_type: form.product_type,
      retail_price: Number(form.retail_price || 0),
      wholesale_price: form.wholesale_enabled ? Number(form.wholesale_price || 0) : null,
      wholesale_enabled: form.wholesale_enabled,
      min_wholesale_qty: Number(form.min_wholesale_qty || 0),
      unit: form.unit.trim() || "kg",
      stock_quantity: Number(form.stock_quantity || 0),
      low_stock_threshold: Number(form.low_stock_threshold || 0),
      is_active: form.is_active,
      is_featured: form.is_featured,
      breed: form.breed.trim(),
      age_months: form.age_months === "" ? null : Number(form.age_months),
      gender: form.gender.trim(),
      weight_kg: form.weight_kg === "" ? null : Number(form.weight_kg),
      health_info: form.health_info.trim(),
      harvest_info: form.harvest_info.trim(),
      produce_type: form.produce_type.trim(),
      images: images
        .filter((image) => image.image_url.trim())
        .map((image, index) => ({
          image_url: image.image_url.trim(),
          alt_text: image.alt_text.trim() || form.name.trim(),
          is_primary: image.is_primary,
          sort_order: index,
        })),
    };

    setSaving(true);
    try {
      if (editing) {
        await api.put<ApiResponse<Product>>(`/admin/products/${id}`, payload);
        success("Product updated.");
      } else {
        await api.post<ApiResponse<Product>>("/admin/products", payload);
        success("Product created.");
      }
      navigate("/admin/products");
    } catch (err) {
      setError(getApiError(err, "The product could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  if (productLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-5 w-5 text-leaf-600" />
      </div>
    );
  }

  if (productError && editing) {
    return (
      <div className="admin-card p-8 text-center">
        <AlertCircle className="mx-auto h-7 w-7 text-rose-500" />
        <p className="mt-3 text-sm font-bold text-forest-900">This product could not be loaded.</p>
        <p className="mt-1 text-xs text-stone-500">{productError}</p>
        <Link to="/admin/products" className="admin-btn-secondary mt-4">
          Back to products
        </Link>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-5 w-5 text-leaf-600" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/products" className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 transition hover:text-forest-700">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to products
        </Link>
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate("/admin/products")} className="admin-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="admin-btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : headline}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="text-xs font-medium leading-5 text-rose-800">{error}</p>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] xl:items-start">
        <div className="space-y-4">
          <section className="admin-card p-5">
            <h2 className="font-sans text-sm font-bold text-forest-900">Basic details</h2>
            <p className="text-[11px] text-stone-500">Names, category and catalogue identity.</p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="admin-label">Product name *</label>
                <input
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  className="admin-input"
                  placeholder="e.g. Fresh Tomatoes"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Swahili name</label>
                <input
                  value={form.name_sw}
                  onChange={(event) => update("name_sw", event.target.value)}
                  className="admin-input"
                  placeholder="e.g. Nyanya Mbichi"
                />
              </div>
              <div>
                <label className="admin-label">Category *</label>
                <select
                  value={form.category_id}
                  onChange={(event) => update("category_id", event.target.value)}
                  className="admin-input"
                  required
                >
                  <option value="">Select category</option>
                  {(categories || []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="admin-label">URL slug</label>
                <div className="flex gap-2">
                  <input
                    value={form.slug}
                    onChange={(event) => update("slug", event.target.value)}
                    className="admin-input"
                    placeholder="fresh-tomatoes"
                  />
                  <button
                    type="button"
                    onClick={() => update("slug", slugify(form.name))}
                    className="admin-btn-secondary shrink-0 px-3 text-[11px]"
                  >
                    Generate
                  </button>
                </div>
              </div>
              <div>
                <label className="admin-label">SKU</label>
                <input
                  value={form.sku}
                  onChange={(event) => update("sku", event.target.value)}
                  className="admin-input"
                  placeholder="Leave blank to generate"
                />
              </div>
              <div>
                <label className="admin-label">Product type</label>
                <select
                  value={form.product_type}
                  onChange={(event) => update("product_type", event.target.value as FormState["product_type"])}
                  className="admin-input"
                >
                  <option value="produce">Produce</option>
                  <option value="livestock">Livestock</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Unit</label>
                <select value={form.unit} onChange={(event) => update("unit", event.target.value)} className="admin-input">
                  <option value="kg">Kilogram (kg)</option>
                  <option value="animal">Animal</option>
                  <option value="bird">Bird</option>
                  <option value="bunch">Bunch</option>
                  <option value="crate">Crate</option>
                  <option value="litre">Litre</option>
                  <option value="piece">Piece</option>
                  <option value="bag">Bag</option>
                </select>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Toggle
                checked={form.is_active}
                onChange={(value) => update("is_active", value)}
                label="Visible in store"
                hint="Inactive products are hidden from the public catalogue."
              />
              <Toggle
                checked={form.is_featured}
                onChange={(value) => update("is_featured", value)}
                label="Featured product"
                hint="Feature eligible products on the home and products pages."
              />
            </div>
          </section>

          <section className="admin-card p-5">
            <h2 className="font-sans text-sm font-bold text-forest-900">Pricing & stock</h2>
            <p className="text-[11px] text-stone-500">Prices are in Tanzanian shillings. Retail and wholesale rules are enforced by the backend.</p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="admin-label">Retail price *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.retail_price}
                  onChange={(event) => update("retail_price", event.target.value)}
                  className="admin-input"
                  placeholder="0"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Minimum wholesale quantity</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.min_wholesale_qty}
                  onChange={(event) => update("min_wholesale_qty", event.target.value)}
                  className="admin-input"
                  disabled={!form.wholesale_enabled}
                />
              </div>
              <div className="sm:col-span-2">
                <Toggle
                  checked={form.wholesale_enabled}
                  onChange={(value) => update("wholesale_enabled", value)}
                  label="Wholesale sales enabled"
                  hint="Customers can choose wholesale pricing once the minimum quantity is met."
                />
              </div>
              {form.wholesale_enabled && (
                <div>
                  <label className="admin-label">Wholesale price *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.wholesale_price}
                    onChange={(event) => update("wholesale_price", event.target.value)}
                    className="admin-input"
                    placeholder="0"
                    required
                  />
                </div>
              )}
              <div>
                <label className="admin-label">Stock quantity</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.stock_quantity}
                  onChange={(event) => update("stock_quantity", event.target.value)}
                  className="admin-input"
                />
                <p className="mt-1 text-[10px] text-stone-400">Use Inventory adjustments after creation to keep movement history.</p>
              </div>
              <div>
                <label className="admin-label">Low stock threshold</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.low_stock_threshold}
                  onChange={(event) => update("low_stock_threshold", event.target.value)}
                  className="admin-input"
                />
              </div>
            </div>
          </section>

          <section className="admin-card p-5">
            <h2 className="font-sans text-sm font-bold text-forest-900">Descriptions</h2>
            <p className="text-[11px] text-stone-500">Keep descriptions factual and avoid unverified claims.</p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="admin-label">Short description</label>
                <input
                  value={form.short_description}
                  onChange={(event) => update("short_description", event.target.value)}
                  className="admin-input"
                  maxLength={300}
                  placeholder="A short summary shown on cards and search results"
                />
              </div>
              <div>
                <label className="admin-label">Full description</label>
                <textarea
                  value={form.description}
                  onChange={(event) => update("description", event.target.value)}
                  className="admin-input min-h-28"
                  placeholder="Describe the product, condition and availability"
                />
              </div>
              <div>
                <label className="admin-label">Full description (Swahili)</label>
                <textarea
                  value={form.description_sw}
                  onChange={(event) => update("description_sw", event.target.value)}
                  className="admin-input min-h-24"
                  placeholder="Maelezo kwa Kiswahili"
                />
              </div>
            </div>
          </section>

          {form.product_type === "livestock" && (
            <section className="admin-card p-5">
              <h2 className="font-sans text-sm font-bold text-forest-900">Livestock details</h2>
              <p className="text-[11px] text-stone-500">
                Only record details that are verified. Individual animal records can be managed in Inventory.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="admin-label">Breed</label>
                  <input value={form.breed} onChange={(event) => update("breed", event.target.value)} className="admin-input" />
                </div>
                <div>
                  <label className="admin-label">Gender</label>
                  <select value={form.gender} onChange={(event) => update("gender", event.target.value)} className="admin-input">
                    <option value="">Not specified</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="mixed">Mixed</option>
                  </select>
                </div>
                <div>
                  <label className="admin-label">Age (months)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.age_months}
                    onChange={(event) => update("age_months", event.target.value)}
                    className="admin-input"
                  />
                </div>
                <div>
                  <label className="admin-label">Average weight (kg)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.weight_kg}
                    onChange={(event) => update("weight_kg", event.target.value)}
                    className="admin-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="admin-label">Health information</label>
                  <textarea
                    value={form.health_info}
                    onChange={(event) => update("health_info", event.target.value)}
                    className="admin-input min-h-24"
                    placeholder="Verified health notes shared with customers"
                  />
                </div>
              </div>
            </section>
          )}

          {form.product_type === "produce" && (
            <section className="admin-card p-5">
              <h2 className="font-sans text-sm font-bold text-forest-900">Produce details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="admin-label">Produce type</label>
                  <input
                    value={form.produce_type}
                    onChange={(event) => update("produce_type", event.target.value)}
                    className="admin-input"
                    placeholder="e.g. leafy greens, fruit vegetable"
                  />
                </div>
                <div>
                  <label className="admin-label">Harvest & availability note</label>
                  <input
                    value={form.harvest_info}
                    onChange={(event) => update("harvest_info", event.target.value)}
                    className="admin-input"
                    placeholder="e.g. Availability varies with the harvest"
                  />
                </div>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="admin-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-sm font-bold text-forest-900">Product images</h2>
                <p className="text-[11px] text-stone-500">The primary image is used on cards and listings.</p>
              </div>
              <button type="button" onClick={addImage} className="admin-btn-secondary px-3 py-2 text-[11px]">
                <ImagePlus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {images.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center">
                <ImagePlus className="mx-auto h-6 w-6 text-stone-300" />
                <p className="mt-2 text-[11px] text-stone-400">No images yet. Add an image URL or upload a file.</p>
                <button type="button" onClick={addImage} className="admin-btn-secondary mt-3 px-3 py-2 text-[11px]">
                  Add first image
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {images.map((image, index) => (
                  <div key={index} className="rounded-xl border border-stone-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Image {index + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPrimary(index)}
                          title="Set as primary image"
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg transition",
                            image.is_primary
                              ? "bg-amber-100 text-amber-700"
                              : "text-stone-400 hover:bg-stone-100 hover:text-amber-600",
                          )}
                        >
                          <Star className={cn("h-3.5 w-3.5", image.is_primary && "fill-current")} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          title="Remove image"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2">
                      <ImageUploader
                        value={image.image_url}
                        onChange={(value) => updateImage(index, { image_url: value })}
                        label="Image URL"
                        hint=""
                      />
                    </div>
                    <input
                      value={image.alt_text}
                      onChange={(event) => updateImage(index, { alt_text: event.target.value })}
                      className="admin-input mt-2"
                      placeholder="Alt text / description"
                    />
                    {image.is_primary && (
                      <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-600">Primary image</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-card p-4">
            <p className="text-[11px] leading-6 text-stone-500">
              <span className="font-bold text-forest-900">Note:</span> Product prices, units and stock are used to
              recalculate every order on the server. Do not enter estimated livestock details as verified facts.
            </p>
          </section>
        </aside>
      </div>

      <div className="flex justify-end gap-2 pb-2">
        <button type="button" onClick={() => navigate("/admin/products")} className="admin-btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="admin-btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving…" : headline}
        </button>
      </div>
    </form>
  );
}
