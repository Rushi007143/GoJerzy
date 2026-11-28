import { BadgeDollarSign, CalendarCheck, CalendarDays, CarFront, Compass, Inbox, LayoutDashboard, LogOut, Map, Settings, UserRound } from 'lucide-react'
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Logo } from '../components/brand/Logo'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiEnabled } from '../lib/api'
import { cn } from '../lib/cn'
import { AuthProvider, useAuth } from './auth'
import AccountPage from './pages/AccountPage'
import BookingDetailPage from './pages/BookingDetailPage'
import BookingsPage from './pages/BookingsPage'
import CalendarPage from './pages/CalendarPage'
import ExperiencesAdminPage from './pages/ExperiencesAdminPage'
import PricingPage from './pages/PricingPage'
import VehiclePage from './pages/VehiclePage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import MessagesPage from './pages/MessagesPage'
import SettingsPage from './pages/SettingsPage'
import ToursAdminPage from './pages/ToursAdminPage'
import { Loading } from './ui'

export default function AdminApp() {
  usePageMeta({ title: 'Admin | gojerzy', noindex: true })
  if (!apiEnabled) {
    return (
      <div className="grid min-h-screen place-items-center bg-pavement p-6">
        <div className="max-w-md rounded-2xl bg-white p-8 ring-1 ring-line">
          <Logo />
          <h1 className="mt-6 text-2xl">Admin needs the booking server</h1>
          <p className="mt-3 text-ink-soft">
            Set <code className="rounded bg-pavement px-1.5 py-0.5 text-sm">VITE_API_URL</code> to your API address and rebuild the site to manage bookings
            here. See the README for setup steps.
          </p>
        </div>
      </div>
    )
  }
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="bookings/:id" element={<BookingDetailPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="destinations" element={<ToursAdminPage />} />
            <Route path="tours" element={<Navigate to="/admin/destinations" replace />} />
            <Route path="experiences" element={<ExperiencesAdminPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="vehicle" element={<VehiclePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="account" element={<AccountPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AuthProvider>
  )
}

function RequireAuth() {
  const { token, user, checking } = useAuth()
  const location = useLocation()
  if (!token) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  if (checking || !user) return <Loading label="Checking your session" />
  return <Outlet />
}

const nav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/admin/calendar', label: 'SUV calendar', icon: CalendarDays },
  { to: '/admin/messages', label: 'Messages', icon: Inbox },
  { to: '/admin/destinations', label: 'Destinations', icon: Map },
  { to: '/admin/experiences', label: 'Experiences', icon: Compass },
  { to: '/admin/pricing', label: 'Pricing', icon: BadgeDollarSign },
  { to: '/admin/vehicle', label: 'Vehicle & availability', icon: CarFront },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/account', label: 'Account', icon: UserRound },
]

function AdminLayout() {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen bg-pavement lg:grid lg:grid-cols-[15rem_1fr]">
      <div className="bg-navy-950">
        <aside className="relative text-white lg:sticky lg:top-0 lg:h-screen">
          <div className="flex items-center justify-between px-5 py-4 lg:block lg:py-6">
            <Logo tone="light" />
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-sky-100 hover:bg-white/10 lg:hidden"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
            </button>
          </div>
          <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3 lg:px-3">
            <ul className="flex gap-1 lg:flex-col">
              {nav.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold',
                        isActive ? 'bg-white text-navy-900' : 'text-sky-100/80 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <n.icon className="h-4 w-4" aria-hidden="true" />
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="hidden px-5 py-6 text-sm lg:absolute lg:bottom-0 lg:block">
            <p className="truncate text-sky-100/70">{user?.email}</p>
            <button type="button" onClick={logout} className="mt-2 inline-flex items-center gap-2 font-bold text-white hover:underline">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        </aside>
      </div>
      <main className="min-w-0 p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  )
}
