import { useCallback, useEffect, useState } from "react";
import type { ApiResponse } from "@/types";
import { api, getApiError } from "@/lib/api";

export function useFetch<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [meta, setMeta] = useState<ApiResponse<T>["meta"]>();
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!url) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .get<ApiResponse<T>>(url, { signal: controller.signal })
      .then((response) => {
        setData(response.data.data);
        setMeta(response.data.meta);
      })
      .catch((err) => {
        if (err?.code === "ERR_CANCELED") return;
        setError(getApiError(err, "Could not load this content."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [url, version]);

  const refetch = useCallback(() => setVersion((value) => value + 1), []);
  return { data, meta, loading, error, refetch, setData };
}
