import { Mountain } from 'lucide-react'
import { useState } from 'react'
import { photoSrcSet, photoUrl, type Photo } from '../../content/images'
import { cn } from '../../lib/cn'

interface Props {
  /** null shows a designed placeholder (used until the owner uploads a photo). */
  photo: Photo | null
  /** Name shown on the placeholder. */
  label?: string
  /** Width/height ratio used to crop on the image CDN. */
  aspect?: number
  sizes?: string
  priority?: boolean
  className?: string
  imgClassName?: string
}

/**
 * Responsive, lazy-loaded image. Without a photo — or if it fails to load —
 * a calm navy panel with the place name takes its place instead of a broken image.
 */
export function SmartImage({ photo, label, aspect, sizes = '100vw', priority = false, className, imgClassName }: Props) {
  const [failed, setFailed] = useState(false)
  const showPhoto = photo && !failed
  return (
    <div
      className={cn('relative overflow-hidden bg-gradient-to-br from-navy-800 via-navy-700 to-sky-700', className)}
      {...(!showPhoto && label ? { role: 'img', 'aria-label': label } : {})}
    >
      {showPhoto ? (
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
      ) : (
        label && (
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-end p-5 text-white">
            <Mountain className="mb-2 h-7 w-7 text-sky-400" strokeWidth={1.75} />
            <span className="text-xl leading-tight font-extrabold">{label}</span>
          </div>
        )
      )}
    </div>
  )
}
