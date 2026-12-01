import { useCallback, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string) {
  const subscribe = useCallback((fn: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', fn);
    return () => list.removeEventListener('change', fn);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
