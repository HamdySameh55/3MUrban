import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '../../utils'

export default function ImageWithFallback({ src, alt, className, wrapperClassName, ...props }) {
  const [failed, setFailed] = useState(false)

  if (failed || !src) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-[linear-gradient(135deg,#EEEAE3_0%,#E2DCD2_100%)] text-muted/50',
          wrapperClassName,
          className,
        )}
        aria-label={alt}
      >
        <ImageOff className="h-7 w-7" strokeWidth={1.2} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn(className)}
      loading="lazy"
      {...props}
    />
  )
}
