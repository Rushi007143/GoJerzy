import { useState } from 'react'
import { photoSrcSet, photoUrl, type Photo } from '../../content/images'
import { cn } from '../../lib/cn'

interface Props {
  photo: Photo
  /** Width/height ratio used to crop on the image CDN. */
  aspect?: number
  sizes?: string
  priority?: boolean
  className?: string
  imgClassName?: string
}

/**
 * Responsive, lazy-loaded image. If the image fails to load, a calm navy
 * gradient takes its place instead of a broken-image icon.
 */
export function SmartImage({ photo, aspect, sizes = '100vw', priority = false, className, imgClassName }: Props) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-br from-navy-800 via-navy-700 to-sky-700', className)}>
      {!failed && (
        <img
          src={photoUrl(photo, 1080, aspect)}
          srcSet={photoSrcSet(photo, aspect)}
          sizes={sizes}
          alt={photo.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      )}
    </div>
  )
}
