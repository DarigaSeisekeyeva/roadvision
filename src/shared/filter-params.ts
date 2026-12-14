import { useSearchParams } from 'react-router-dom';

export function useFilterParams() {
  const [params, setParams] = useSearchParams();

  function update(values: Record<string, string>) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(values)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  }

  return { params, update };
}
