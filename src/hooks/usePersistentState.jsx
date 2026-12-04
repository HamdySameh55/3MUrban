import { useEffect, useState } from 'react'

/**
 * A hook that persists state to localStorage.
 * - key: the localStorage key
 * - initialValue: the initial value if no persisted value exists
 *
 * Returns the persisted value and a setter that also saves to localStorage.
 */
export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      if (value === null || value === undefined) {
        localStorage.removeItem(key)
      } else {
        localStorage.setItem(key, JSON.stringify(value))
      }
    } catch {
      // Ignore localStorage errors (e.g., private browsing mode)
    }
  }, [key, value])

  return [value, setValue]
}