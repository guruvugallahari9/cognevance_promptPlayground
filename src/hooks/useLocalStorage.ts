import { useEffect, useState } from 'react';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function parseSafeStorageValue<T>(
  raw: string | null,
  initialValue: T,
  sanitize?: (parsed: unknown) => T
): T {
  if (!raw) return initialValue;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) {
      return initialValue;
    }

    if (sanitize) {
      return sanitize(parsed);
    }

    if (Array.isArray(initialValue)) {
      return (Array.isArray(parsed) ? parsed : initialValue) as T;
    }

    if (isPlainObject(initialValue)) {
      if (!isPlainObject(parsed)) {
        return initialValue;
      }
      return { ...initialValue, ...parsed } as T;
    }

    if (typeof parsed !== typeof initialValue) {
      return initialValue;
    }

    return parsed as T;
  } catch {
    return initialValue;
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  sanitize?: (parsed: unknown) => T
) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return parseSafeStorageValue(item, initialValue, sanitize);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // Ignore storage quota or restricted-mode errors cleanly
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue] as const;
}
