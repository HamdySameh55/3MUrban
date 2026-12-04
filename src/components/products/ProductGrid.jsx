import { cn } from '../../utils'
import ProductCard from './ProductCard'

export function ProductCardSkeleton({ className }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <div className="skeleton aspect-[3/4] w-full rounded-2xl" />
      <div className="space-y-2 pt-4">
        <div className="skeleton h-2.5 w-1/3 rounded-full" />
        <div className="skeleton h-3.5 w-4/5 rounded-full" />
        <div className="skeleton h-3 w-1/4 rounded-full" />
      </div>
    </div>
  )
}

export default function ProductGrid({
  products,
  loading = false,
  skeletonCount = 8,
  className,
  columns = 'default',
}) {
  const columnClasses =
    columns === 'wide'
      ? 'grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4'
      : 'grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4'

  if (loading) {
    return (
      <div className={cn('grid', columnClasses, className)}>
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  return (
    <div className={cn('grid', columnClasses, className)}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
