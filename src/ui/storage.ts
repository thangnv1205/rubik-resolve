import { useEffect, useState } from 'react';

export function useStored<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* hết dung lượng / chế độ riêng tư */
    }
  }, [key, v]);
  return [v, setV];
}

export function useLearned() {
  return useStored<Record<string, boolean>>('rubik.learned', {});
}
