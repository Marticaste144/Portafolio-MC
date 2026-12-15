import { useEffect, useState } from 'react';

export function usePreference<T>(key: string, initial: T, valid: (value: unknown) => value is T) {
  const [value, setValue] = useState<T>(() => { try { const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null'); return valid(stored) ? stored : initial; } catch { return initial; } });
  const [persisted, setPersisted] = useState(true);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); setPersisted(true); } catch { setPersisted(false); } }, [key, value]);
  return [value, setValue, persisted] as const;
}
