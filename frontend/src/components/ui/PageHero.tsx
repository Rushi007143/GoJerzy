import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Photo } from '../../content/images'
import { SmartImage } from './SmartImage'

export interface Crumb {
  label: string
  to?: string
}

/** Inner-page header: optional photo, breadcrumb trail, title and intro. */
export function PageHero({
  title,
  intro,
  crumbs,
  photo,
  children,
}: {
  title: ReactNode
  intro?: ReactNode
  crumbs?: Crumb[]
  photo?: Photo
  children?: ReactNode
}) {
  return (
    <header className="relative isolate overflow-hidden bg-navy-900 text-white">
      {photo && (
        <>
          <SmartImage photo={photo} aspect={16 / 7} priority className="absolute inset-0 -z-20 h-full w-full" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/95 via-navy-900/85 to-navy-900/40" />
        </>
      )}
      <div className="container-page pb-14 pt-32 sm:pb-20 sm:pt-40">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-sky-100/80">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 opacity-70" />}
                  {c.to ? (
                    <Link to={c.to} className="underline-offset-4 hover:text-white hover:underline">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-white">
                      {c.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="max-w-3xl text-4xl text-white sm:text-5xl">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg text-sky-100/90">{intro}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </header>
  )
}
