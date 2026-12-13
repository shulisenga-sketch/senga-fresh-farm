import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSEO } from "@/lib/seo";
import { Logo } from "@/components/ui/Logo";

export function AdminLoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSEO({ title: "Administrator Sign In", noIndex: true });

  useEffect(() => {
    if (user) {
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith("/admin") ? from : "/admin", { replace: true });
    }
  }, [user, navigate, location.state]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F3EE]">
        <Loader2 className="h-6 w-6 animate-spin text-leaf-600" />
      </div>
    );
  }

  if (user) return <Navigate to="/admin" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F5F3EE] lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden overflow-hidden bg-forest-900 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute inset-0 bg-hero-pattern opacity-70" />
        <div className="absolute -right-32 top-16 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full border border-earth-300/10" />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative max-w-md">
          <span className="eyebrow-light">
            <span className="h-px w-7 bg-earth-300/70" />
            Business administration
          </span>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.02em] xl:text-5xl">
            Run the farm store from one clear workspace.
          </h1>
          <p className="mt-4 text-sm leading-7 text-forest-100">
            Manage products, orders, stock, livestock records and customer messages for SENGA FRESH FARM.
          </p>
          <ul className="mt-7 space-y-3 text-sm text-forest-100">
            {[
              "Real order and sales overview",
              "Retail and wholesale catalogue control",
              "Stock and livestock records",
              "Customer and delivery details",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-forest-300">
          <ShieldCheck className="h-4 w-4 text-earth-300" />
          Protected administrator access
        </div>
      </div>

      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="mt-8 lg:mt-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf-600">Administrator</p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-forest-900">Sign in to your dashboard</h1>
            <p className="mt-2 text-sm leading-6 text-stone-500">
              Use the administrator account created for this business.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium leading-5 text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="admin-label">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  className="admin-input pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="admin-label">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  className="admin-input px-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition hover:text-forest-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="admin-btn-primary w-full py-3">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-stone-200 pt-5">
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 transition hover:text-forest-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to the store
            </Link>
            <span className="text-[10px] text-stone-400">SENGA FRESH FARM</span>
          </div>
        </div>
      </div>
    </div>
  );
}
