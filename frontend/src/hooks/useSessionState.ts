import { useEffect, useState } from 'react'

/** useState persisted in sessionStorage (survives a refresh, cleared when the tab closes). */
export function useSessionState<T>(key: string, initial: () => T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) return { ...initial(), ...JSON.parse(raw) } as T
    } catch {
      /* storage unavailable or corrupt */
    }
    return initial()
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage full or blocked — keep working in memory */
    }
  }, [key, value])
  return [value, setValue]
}
