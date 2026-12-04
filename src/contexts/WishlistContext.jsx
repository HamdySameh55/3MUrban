import { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { usePersistentState } from '../hooks'
import { useToast } from './ToastContext'
import { useAuth } from './AuthContext'
import api from '../services/api'

const WishlistContext = createContext(null)

export function WishlistProvider({ children }) {
  const [ids, setIds] = usePersistentState('3murban-wishlist', [])
  const { addToast } = useToast()
  const { t } = useTranslation()
  const { user } = useAuth()
  const isCustomer = Boolean(user) && (user.role || '').toLowerCase() === 'customer'

  useEffect(() => {
    if (!isCustomer) return
    let isMounted = true
    api.get('/api/wishlist')
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          const backendIds = data.map((item) => String(item.productId))
          setIds((prev) => Array.from(new Set([...prev, ...backendIds])))
        }
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [isCustomer, setIds])

  const toggleWishlist = useCallback(
    (productId) => {
      const strId = String(productId)
      const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)

      setIds((current) => {
        const isSaved = current.includes(strId) || current.includes(productId)
        if (isSaved) {
          if (isCustomer && !isNaN(numId)) {
            api.delete(`/api/wishlist/${numId}`).catch(() => {})
          }
          addToast(t('toast.wishlistRemoved'), 'info')
          return current.filter((id) => String(id) !== strId)
        } else {
          if (isCustomer && !isNaN(numId)) {
            api.post(`/api/wishlist/${numId}`).catch(() => {})
          }
          addToast(t('toast.wishlistAdded'), 'success')
          return [...current, strId]
        }
      })
    },
    [addToast, isCustomer, setIds, t],
  )

  const removeFromWishlist = useCallback(
    (productId) => {
      const strId = String(productId)
      const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
      if (isCustomer && !isNaN(numId)) {
        api.delete(`/api/wishlist/${numId}`).catch(() => {})
      }
      setIds((current) => current.filter((id) => String(id) !== strId))
      addToast(t('toast.wishlistRemoved'), 'info')
    },
    [addToast, isCustomer, setIds, t],
  )

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      isWishlisted: (productId) => ids.includes(String(productId)) || ids.includes(productId),
      toggleWishlist,
      removeFromWishlist,
      clearWishlist: () => setIds([]),
    }),
    [ids, toggleWishlist, removeFromWishlist, setIds],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export const useWishlist = () => {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist must be used inside WishlistProvider')
  return context
}
