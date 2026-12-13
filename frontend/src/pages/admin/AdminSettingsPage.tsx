import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Globe2,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  Store,
  Truck,
} from "lucide-react";
import type { ApiResponse, BusinessSettings, Language } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { useSettings } from "@/contexts/SettingsContext";
import { AdminEmpty, ImageUploader } from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";

type SettingsForm = Omit<BusinessSettings, "delivery_fee" | "free_delivery_minimum"> & {
  delivery_fee: string;
  free_delivery_minimum: string;
};

function toForm(settings: BusinessSettings): SettingsForm {
  return {
    ...settings,
    delivery_fee: String(settings.delivery_fee ?? 0),
    free_delivery_minimum: String(settings.free_delivery_minimum ?? 0),
  };
}

const URL_FIELDS: Array<{ key: keyof SettingsForm; label: string; image?: boolean }> = [
  { key: "logo_url", label: "Logo", image: true },
  { key: "hero_image_url", label: "Hero image", image: true },
  { key: "about_image_url", label: "About image", image: true },
  { key: "google_maps_url", label: "Google Maps link" },
  { key: "facebook_url", label: "Facebook link" },
  { key: "instagram_url", label: "Instagram link" },
  { key: "tiktok_url", label: "TikTok link" },
];

export function AdminSettingsPage() {
  const { success, error: toastError } = useToast();
  const { applySettings, refresh } = useSettings();
  const { data: settings, loading, error, refetch } = useFetch<BusinessSettings>("/admin/settings");
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useSEO({ title: "Business settings", noIndex: true });

  useEffect(() => {
    if (settings) {
      setForm(toForm(settings));
      setFormError(null);
    }
  }, [settings]);

  const update = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setFormError(null);

    if (!form.business_name.trim()) {
      setFormError("The business name is required.");
      return;
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError("Enter a valid email address, or leave the email field blank.");
      return;
    }
    for (const field of URL_FIELDS) {
      const raw = String(form[field.key] ?? "").trim();
      if (!raw) continue;
      const valid = raw.startsWith("http://") || raw.startsWith("https://") || (field.image && raw.startsWith("/"));
      if (!valid) {
        setFormError(`${field.label} must be a full http:// or https:// link${field.image ? " or a site path starting with /" : ""}.`);
        return;
      }
    }
    if (Number(form.delivery_fee) < 0 || Number(form.free_delivery_minimum) < 0) {
      setFormError("Delivery amounts cannot be negative.");
      return;
    }

    setSaving(true);
    try {
      const response = await api.put<ApiResponse<BusinessSettings>>("/admin/settings", {
        business_name: form.business_name.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        about_story: form.about_story.trim(),
        mission: form.mission.trim(),
        vision: form.vision.trim(),
        core_values: form.core_values.trim(),
        logo_url: form.logo_url.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim(),
        location: form.location.trim(),
        address: form.address.trim(),
        google_maps_url: form.google_maps_url.trim(),
        facebook_url: form.facebook_url.trim(),
        instagram_url: form.instagram_url.trim(),
        tiktok_url: form.tiktok_url.trim(),
        working_hours: form.working_hours.trim(),
        delivery_info: form.delivery_info.trim(),
        delivery_fee: Number(form.delivery_fee || 0),
        free_delivery_minimum: Number(form.free_delivery_minimum || 0),
        currency: form.currency.trim() || "TZS",
        default_language: form.default_language,
        hero_image_url: form.hero_image_url.trim(),
        about_image_url: form.about_image_url.trim(),
      });
      setForm(toForm(response.data.data));
      applySettings(response.data.data);
      await refresh();
      success("Business settings saved.");
    } catch (err) {
      const message = getApiError(err, "The business settings could not be saved.");
      setFormError(message);
      toastError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-card flex min-h-64 items-center justify-center">
        <Spinner className="h-5 w-5 text-leaf-600" />
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="admin-card">
        <AdminEmpty
          title="Business settings could not be loaded"
          message={error || undefined}
          action={
            <button onClick={refetch} className="admin-btn-primary">
              Try again
            </button>
          }
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Business settings</h2>
          <p className="text-xs text-stone-500">
            These values power the public header, footer, home page, About page, contact details and checkout defaults.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              refetch();
              setFormError(null);
            }}
            className="admin-btn-secondary"
            disabled={saving}
          >
            <RotateCcw className="h-4 w-4" />
            Reload
          </button>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </div>

      {formError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium leading-5 text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {formError}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-earth-200 bg-earth-50 px-4 py-3 text-[11px] leading-5 text-earth-800">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Only publish verified business details. The business email and street address are blank by default — do not
          invent them. Phone and WhatsApp are the confirmed public contact numbers.
        </p>
      </div>

      <section className="admin-card overflow-hidden">
        <SectionHeader
          icon={<Building2 className="h-4 w-4" />}
          title="Farm identity"
          description="The name, story and imagery used across the website."
        />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="admin-label">Business name *</label>
            <input
              value={form.business_name}
              onChange={(event) => update("business_name", event.target.value)}
              className="admin-input"
              maxLength={150}
              required
            />
          </div>
          <div>
            <label className="admin-label">Tagline</label>
            <input
              value={form.tagline}
              onChange={(event) => update("tagline", event.target.value)}
              className="admin-input"
              maxLength={255}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Short description</label>
            <textarea
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              className="admin-input min-h-20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Our story (About page)</label>
            <textarea
              value={form.about_story}
              onChange={(event) => update("about_story", event.target.value)}
              className="admin-input min-h-28"
            />
          </div>
          <div>
            <label className="admin-label">Mission</label>
            <textarea
              value={form.mission}
              onChange={(event) => update("mission", event.target.value)}
              className="admin-input min-h-24"
            />
          </div>
          <div>
            <label className="admin-label">Vision</label>
            <textarea
              value={form.vision}
              onChange={(event) => update("vision", event.target.value)}
              className="admin-input min-h-24"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Core values</label>
            <input
              value={form.core_values}
              onChange={(event) => update("core_values", event.target.value)}
              className="admin-input"
              placeholder="e.g. Integrity · Quality · Care"
            />
          </div>
          <div className="sm:col-span-2">
            <ImageUploader
              value={form.logo_url}
              onChange={(value) => update("logo_url", value)}
              label="Logo"
              hint="Upload a transparent PNG or SVG, or use /logo.svg."
            />
          </div>
        </div>
      </section>

      <section className="admin-card overflow-hidden">
        <SectionHeader
          icon={<MapPin className="h-4 w-4" />}
          title="Contact & location"
          description="How customers reach and find the farm."
        />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="admin-label">Phone</label>
            <input
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              className="admin-input"
              maxLength={30}
            />
          </div>
          <div>
            <label className="admin-label">WhatsApp number</label>
            <input
              value={form.whatsapp}
              onChange={(event) => update("whatsapp", event.target.value)}
              className="admin-input"
              maxLength={30}
            />
          </div>
          <div>
            <label className="admin-label">Business email</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              className="admin-input"
              placeholder="Leave blank if not confirmed"
              maxLength={191}
            />
          </div>
          <div>
            <label className="admin-label">Working hours</label>
            <input
              value={form.working_hours}
              onChange={(event) => update("working_hours", event.target.value)}
              className="admin-input"
              maxLength={255}
            />
          </div>
          <div>
            <label className="admin-label">Location</label>
            <input
              value={form.location}
              onChange={(event) => update("location", event.target.value)}
              className="admin-input"
              placeholder="Chamwino, Dodoma, Tanzania"
              maxLength={255}
            />
          </div>
          <div>
            <label className="admin-label">Street address / landmark</label>
            <input
              value={form.address}
              onChange={(event) => update("address", event.target.value)}
              className="admin-input"
              placeholder="Optional — only if confirmed"
              maxLength={500}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Google Maps link</label>
            <input
              value={form.google_maps_url}
              onChange={(event) => update("google_maps_url", event.target.value)}
              className="admin-input"
              placeholder="https://maps.google.com/…"
            />
          </div>
          <div>
            <label className="admin-label">Facebook</label>
            <input
              value={form.facebook_url}
              onChange={(event) => update("facebook_url", event.target.value)}
              className="admin-input"
              placeholder="https://facebook.com/…"
            />
          </div>
          <div>
            <label className="admin-label">Instagram</label>
            <input
              value={form.instagram_url}
              onChange={(event) => update("instagram_url", event.target.value)}
              className="admin-input"
              placeholder="https://instagram.com/…"
            />
          </div>
          <div>
            <label className="admin-label">TikTok</label>
            <input
              value={form.tiktok_url}
              onChange={(event) => update("tiktok_url", event.target.value)}
              className="admin-input"
              placeholder="https://tiktok.com/@…"
            />
          </div>
          <div>
            <label className="admin-label">Currency</label>
            <input
              value={form.currency}
              onChange={(event) => update("currency", event.target.value.toUpperCase())}
              className="admin-input"
              maxLength={10}
            />
          </div>
        </div>
      </section>

      <section className="admin-card overflow-hidden">
        <SectionHeader
          icon={<Truck className="h-4 w-4" />}
          title="Delivery & storefront"
          description="Checkout defaults and the imagery shown on the home and About pages."
        />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="admin-label">Default delivery fee (TZS)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.delivery_fee}
              onChange={(event) => update("delivery_fee", event.target.value)}
              className="admin-input"
            />
            <p className="mt-1.5 text-[10px] leading-5 text-stone-400">
              Keep at 0 if delivery charges are agreed per order. Do not publish a fee you have not confirmed.
            </p>
          </div>
          <div>
            <label className="admin-label">Free delivery from (TZS)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.free_delivery_minimum}
              onChange={(event) => update("free_delivery_minimum", event.target.value)}
              className="admin-input"
            />
            <p className="mt-1.5 text-[10px] leading-5 text-stone-400">
              0 disables the free-delivery threshold.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Delivery information</label>
            <textarea
              value={form.delivery_info}
              onChange={(event) => update("delivery_info", event.target.value)}
              className="admin-input min-h-24"
            />
          </div>
          <div>
            <label className="admin-label">Default language</label>
            <select
              value={form.default_language}
              onChange={(event) => update("default_language", event.target.value as Language)}
              className="admin-input"
            >
              <option value="en">English</option>
              <option value="sw">Kiswahili</option>
            </select>
          </div>
          <div className="flex items-end">
            <p className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#FAF8F2] px-3.5 py-2.5 text-[11px] leading-5 text-stone-500">
              <Globe2 className="h-4 w-4 shrink-0 text-leaf-600" />
              The switcher still lets visitors choose either language.
            </p>
          </div>
          <div className="sm:col-span-2">
            <ImageUploader
              value={form.hero_image_url}
              onChange={(value) => update("hero_image_url", value)}
              label="Home hero image"
            />
          </div>
          <div className="sm:col-span-2">
            <ImageUploader
              value={form.about_image_url}
              onChange={(value) => update("about_image_url", value)}
              label="About page image"
            />
          </div>
        </div>
      </section>

      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-lift backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 px-1 text-[11px] leading-5 text-stone-500">
          <Store className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
          Changes are visible on the public storefront immediately after saving.
        </p>
        <button type="submit" className="admin-btn-primary shrink-0" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-stone-200 bg-[#FAF8F2] px-5 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-forest-900">{title}</h3>
        <p className="mt-0.5 text-[11px] leading-5 text-stone-500">{description}</p>
      </div>
    </div>
  );
}
