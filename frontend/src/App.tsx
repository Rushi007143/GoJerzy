import { lazy, Suspense } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { site } from './config/site'
import { Layout, PageFallback } from './components/layout/Layout'
import { SiteSettingsProvider } from './hooks/SiteSettings'
import HomePage from './pages/HomePage'

// Code-split every page except the homepage.
const ServicesPage = lazy(() => import('./pages/ServicesPage'))
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetailPage'))
const AirportPage = lazy(() => import('./pages/AirportPage'))
const ToursPage = lazy(() => import('./pages/ToursPage'))
const DestinationPage = lazy(() => import('./pages/DestinationPage'))
const DestinationsPage = lazy(() => import('./pages/DestinationsPage'))
const ExperiencePage = lazy(() => import('./pages/ExperiencePage'))
const LocalRidesPage = lazy(() => import('./pages/LocalRidesPage'))
const PlanTripPage = lazy(() => import('./pages/PlanTripPage'))
const BookPage = lazy(() => import('./pages/BookPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const FaqPage = lazy(() => import('./pages/FaqPage'))
const ServiceAreasPage = lazy(() => import('./pages/ServiceAreasPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

const Router = site.routerMode === 'hash' ? HashRouter : BrowserRouter

/** Destination pages keep their original /tours/:slug address; /destinations/:slug points there. */
function DestinationRedirect() {
  const { slug = '' } = useParams()
  return <Navigate to={`/tours/${slug}`} replace />
}

export function App() {
  return (
    <SiteSettingsProvider>
      <Router>
        <Routes>
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<PageFallback />}>
                <AdminApp />
              </Suspense>
            }
          />
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="services/:slug" element={<ServiceDetailPage />} />
            <Route path="airports/:slug" element={<AirportPage />} />
            <Route path="tours" element={<ToursPage />} />
            <Route path="tours/:slug" element={<DestinationPage />} />
            <Route path="destinations" element={<DestinationsPage />} />
            <Route path="destinations/:slug" element={<DestinationRedirect />} />
            <Route path="experiences" element={<Navigate to="/tours" replace />} />
            <Route path="experiences/:slug" element={<ExperiencePage />} />
            <Route path="local-rides" element={<LocalRidesPage />} />
            <Route path="plan-your-trip" element={<PlanTripPage />} />
            <Route path="book" element={<BookPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="service-areas" element={<ServiceAreasPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Router>
    </SiteSettingsProvider>
  )
}
