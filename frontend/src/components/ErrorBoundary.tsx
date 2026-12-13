import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Changing this value (for example the current pathname) clears a caught error. */
  resetKey?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Last line of defence for rendering errors. It keeps a broken page from
 * blanking the whole application and gives the visitor a clear way forward.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the details in the console for developers and monitoring tools.
    console.error("Unhandled application error", error, info.componentStack);
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-5 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-card sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-leaf-600">SENGA FRESH FARM</p>
          <h1 className="mt-2 font-display text-2xl font-semibold text-forest-900">This page could not be displayed</h1>
          <p className="mt-3 text-sm leading-6 text-stone-500">
            Something unexpected happened while loading this page. Your cart and saved details are safe. Please try
            again or return to the home page.
          </p>
          {import.meta.env.DEV && (
            <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-stone-50 p-3 text-left text-[10px] leading-5 text-rose-700">
              {this.state.error.message}
            </pre>
          )}
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={() => window.location.reload()} className="btn-primary">
              <RotateCcw className="h-4 w-4" />
              Reload page
            </button>
            <a href="/" className="btn-outline">
              <Home className="h-4 w-4" />
              Back to home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
