import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { orderService } from '../services/orderService'

const OrdersContext = createContext(null)

export function OrdersProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await orderService.list()
      setOrders(data)
    } catch {
      setError('Unable to load orders.')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    refresh()
  }, [refresh])

  const createOrder = useCallback(async (payload) => {
    const order = await orderService.create(payload)
    setOrders((current) => [order, ...current])
    return order
  }, [])

  const updateOrderStatus = useCallback(async (id, status) => {
    const updated = await orderService.updateStatus(id, status)
    setOrders((current) => current.map((order) => (order.id === id ? updated : order)))
    return updated
  }, [])

  const updateOrderShipping = useCallback(async (id, shippingAmount, changeNotes = null) => {
    const updated = await orderService.updateShipping(id, shippingAmount, changeNotes)
    setOrders((current) => current.map((order) => (order.id === id ? updated : order)))
    return updated
  }, [])

  const value = useMemo(
    () => ({
      orders,
      loading,
      error,
      refresh,
      createOrder,
      updateOrderStatus,
      updateOrderShipping,
      getOrderById: (id) =>
        orders.find(
          (order) => order.id === id || String(order.numericId) === String(id) || order.orderNumber === id,
        ),
      getOrdersForCustomer: (email) =>
        orders.filter((order) => order.customerEmail?.toLowerCase() === email?.toLowerCase()),
    }),
    [orders, loading, error, refresh, createOrder, updateOrderStatus, updateOrderShipping],
  )

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
}

export const useOrders = () => {
  const context = useContext(OrdersContext)
  if (!context) throw new Error('useOrders must be used inside OrdersProvider')
  return context
}
