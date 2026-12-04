import { useCallback, useEffect, useRef, useState } from 'react'

export const usePersistentState = (key, initialValue) => {
  const [state, setState] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored !== null ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      // Storage can be unavailable in private or restricted contexts.
    }
  }, [key, state])

  return [state, setState]
}

export const useDebounce = (value, delay = 250) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export const useClickOutside = (handler) => {
  const ref = useRef(null)
  const callback = useCallback(
    (event) => {
      if (ref.current && !ref.current.contains(event.target)) handler(event)
    },
    [handler],
  )
  useEffect(() => {
    document.addEventListener('mousedown', callback)
    return () => document.removeEventListener('mousedown', callback)
  }, [callback])
  return ref
}

export const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  )
  useEffect(() => {
    const media = window.matchMedia(query)
    const handleChange = () => setMatches(media.matches)
    handleChange()
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [query])
  return matches
}
