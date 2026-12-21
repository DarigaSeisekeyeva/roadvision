import { useSearchParams } from 'react-router-dom';

export function useFilterParams() {
  const [params, setParams] = useSearchParams();

  function update(values: Record<string, string>) {
    // BrowserRouter updates the URL before React commits the new search params.
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

  return { params, update };
}
