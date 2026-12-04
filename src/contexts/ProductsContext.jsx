import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { productService } from '../services/productService'

const ProductsContext = createContext(null)

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [productData, categoryData] = await Promise.all([
        productService.list(),
        productService.listCategories(),
      ])
      setProducts(productData)
      setCategories(categoryData)
    } catch {
      setError('Unable to load the collection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const createProduct = useCallback(async (payload) => {
    const product = await productService.create(payload)
    setProducts((current) => [product, ...current])
    return product
  }, [])

  const updateProduct = useCallback(async (id, payload) => {
    const product = await productService.update(id, payload)
    setProducts((current) => current.map((item) => (item.id === id ? product : item)))
    return product
  }, [])

  const deleteProduct = useCallback(async (id) => {
    await productService.remove(id)
    setProducts((current) => current.filter((item) => item.id !== id))
  }, [])

  const createCategory = useCallback(async (payload) => {
    const category = await productService.createCategory(payload)
    setCategories((current) => [...current, category])
    return category
  }, [])

  const updateCategory = useCallback(async (id, payload) => {
    const category = await productService.updateCategory(id, payload)
    setCategories((current) => current.map((item) => (item.id === id ? category : item)))
    return category
  }, [])

  const deleteCategory = useCallback(async (id) => {
    await productService.removeCategory(id)
    setCategories((current) => current.filter((item) => item.id !== id))
  }, [])

  const value = useMemo(
    () => ({
      products,
      categories,
      loading,
      error,
      refresh: loadData,
      createProduct,
      updateProduct,
      deleteProduct,
      createCategory,
      updateCategory,
      deleteCategory,
      getProductById: (id) => products.find((product) => product.id === id),
      getProductBySlug: (slug) => products.find((product) => product.slug === slug),
      getCategory: (id) => categories.find((category) => category.id === id || category.slug === id),
      getProductCount: (categoryId) => products.filter((product) => product.category === categoryId).length,
    }),
    [
      products,
      categories,
      loading,
      error,
      loadData,
      createProduct,
      updateProduct,
      deleteProduct,
      createCategory,
      updateCategory,
      deleteCategory,
    ],
  )

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export const useProducts = () => {
  const context = useContext(ProductsContext)
  if (!context) throw new Error('useProducts must be used inside ProductsProvider')
  return context
}