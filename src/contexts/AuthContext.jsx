import { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { usePersistentState } from '../hooks'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = usePersistentState('3murban-session', null)

  useEffect(() => {
    let isMounted = true
    authService.getCurrentUser().then((currentUser) => {
      if (isMounted && currentUser) {
        setUser((prev) => ({ ...(prev || {}), ...currentUser }))
      }
    }).catch(() => {})

    const handleUnauthorized = () => {
      setUser(null)
    }
    window.addEventListener('3murban:unauthorized', handleUnauthorized)
    return () => {
      isMounted = false
      window.removeEventListener('3murban:unauthorized', handleUnauthorized)
    }
  }, [setUser])

  const login = useCallback(
    async (email, password) => {
      const authenticated = await authService.login(email, password)
      setUser(authenticated)
      return authenticated
    },
    [setUser],
  )

  const register = useCallback(
    async (payload) => {
      const created = await authService.register(payload)
      setUser(created)
      return created
    },
    [setUser],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
    }
  }, [setUser])

  const updateProfile = useCallback(
    async (payload) => {
      if (!user) throw new Error('Not authenticated')
      const updated = await authService.updateProfile(user.id, payload)
      setUser(updated)
      return updated
    },
    [setUser, user],
  )

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, login, register, logout, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
