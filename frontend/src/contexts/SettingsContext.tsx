import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { ApiResponse, BusinessSettings } from "@/types";
import { api } from "@/lib/api";
import { DEFAULT_SETTINGS } from "@/lib/constants";

interface SettingsContextType {
  settings: BusinessSettings;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  applySettings: (settings: BusinessSettings) => void;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await api.get<ApiResponse<BusinessSettings>>("/settings/public");
      setSettings({ ...DEFAULT_SETTINGS, ...response.data.data });
      setError(null);
    } catch {
      setError("Business settings could not be refreshed; showing saved defaults.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const applySettings = useCallback((next: BusinessSettings) => {
    setSettings({ ...DEFAULT_SETTINGS, ...next });
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, error, refresh, applySettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside SettingsProvider");
  return context;
}
