import { Menu, Phone, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { cn } from '../../lib/cn'
import { formatPhoneDisplay, telHref } from '../../lib/phone'
import { Logo } from '../brand/Logo'
import { ButtonLink } from '../ui/Button'
import { ContactButtons } from './ContactLinks'

export const navItems = [
  { to: '/local-rides', label: 'Local rides' },
  { to: '/tours', label: 'Private tours' },
  { to: '/plan-your-trip', label: 'Plan your trip' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/services/airport-transfers', label: 'Airports' },
  { to: '/contact', label: 'Contact' },
]

export function Header() {
  const { pathname } = useLocation()
  const { contact } = useSiteSettings()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const solid = scrolled && !open

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow] duration-200',
        solid ? 'bg-white/95 shadow-[0_1px_0_var(--color-line)] backdrop-blur' : 'bg-transparent',
      )}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-6">
        <Link to="/" aria-label="gojerzy home" className="relative z-50 rounded-lg">
          <Logo tone={solid ? 'dark' : 'light'} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/services'}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-3.5 py-2 text-[0.95rem] font-bold transition-colors',
                      solid ? 'text-navy-900 hover:bg-navy-900/5' : 'text-white/90 hover:bg-white/10 hover:text-white',
                      isActive && (solid ? 'bg-sky-100' : 'bg-white/15 text-white'),
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {contact.phone && (
            <a
              href={telHref(contact.phone)}
              className={cn('hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-bold xl:inline-flex', solid ? 'text-navy-900' : 'text-white')}
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {formatPhoneDisplay(contact.phone)}
            </a>
          )}
          {/* Phones use the bottom action bar instead */}
          <span className="hidden sm:block">
            <ButtonLink to="/book" size="sm">
              Book now
            </ButtonLink>
          </span>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className={cn(
              'relative z-50 grid h-11 w-11 place-items-center rounded-full lg:hidden',
              solid ? 'text-navy-900 hover:bg-navy-900/5' : 'text-white hover:bg-white/10',
            )}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div id="mobile-menu" hidden={!open} className="fixed inset-0 z-40 overflow-y-auto bg-navy-950 px-5 pb-10 pt-24 text-white lg:hidden">
        <nav aria-label="Mobile">
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {[{ to: '/', label: 'Home' }, ...navItems, { to: '/about', label: 'About' }, { to: '/faq', label: 'FAQ' }].map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end className="flex items-center justify-between py-4 text-2xl font-extrabold tracking-tight">
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-8 grid gap-3">
          <ButtonLink to="/local-rides" size="lg">
            Book a Quick Ride
          </ButtonLink>
          <ButtonLink to="/plan-your-trip" size="lg" variant="outline-light">
            Plan Your Journey
          </ButtonLink>
          <ContactButtons size="lg" callVariant="outline-light" className="grid gap-3" showNumber />
        </div>
      </div>
    </header>
  )
}
