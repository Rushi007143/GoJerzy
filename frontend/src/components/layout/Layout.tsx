import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { FloatingContact } from './FloatingContact'
import { Footer } from './Footer'
import { Header } from './Header'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export function PageFallback() {
  return (
    <div className="grid min-h-[60vh] place-items-center bg-navy-900" role="status" aria-live="polite">
      <span className="sr-only">Loading page</span>
    </div>
  )
}

export function Layout() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-sunset-500 px-4 py-2 font-bold text-navy-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {/* Room for the mobile action bar so it never covers the footer */}
      <div aria-hidden="true" className="h-20 bg-navy-950 md:hidden" />
      <FloatingContact />
    </>
  )
}
