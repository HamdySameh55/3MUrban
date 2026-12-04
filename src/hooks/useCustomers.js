import { useCallback, useEffect, useState } from 'react'
import { authService } from '../services/authService'

export const useCustomers = () => {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await authService.listCustomers()
      setCustomers(data)
    } catch {
      setError('Unable to load customers.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { customers, loading, error, refresh }
}
