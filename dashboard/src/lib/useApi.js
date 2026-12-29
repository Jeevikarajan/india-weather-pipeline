import { useEffect, useState } from "react";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Fetch JSON from the API. While new data loads, the previous data stays on
// screen, so the page doesn't flash when a filter changes.
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, path: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    fetch(BASE_URL + path, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`The API returned an error (${res.status})`);
        return res.json();
      })
      .then((data) => setState({ data, error: null, path }))
      .catch((error) => {
        // An aborted request is one we replaced ourselves, not a failure.
        if (error.name !== "AbortError") {
          setState((prev) => ({ data: prev.data, error, path }));
        }
      });

    return () => controller.abort();
  }, [path, attempt]);

  return {
    data: state.data,
    error: state.error,
    loading: Boolean(path) && state.path !== path,
    retry: () => setAttempt((n) => n + 1),
  };
}
