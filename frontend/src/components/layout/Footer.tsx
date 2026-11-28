import { Link } from 'react-router-dom'
import { site } from '../../config/site'
import { airports } from '../../content/airports'
import { services } from '../../content/services'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { formatPhoneDisplay, telHref } from '../../lib/phone'
import { whatsappLink } from '../../lib/whatsapp'
import { Logo } from '../brand/Logo'

const linkClass = 'text-sky-100/75 transition-colors hover:text-white'

export function Footer() {
  const { contact, experiences } = useSiteSettings()
  const year = new Date().getFullYear()
  const socials = [
    { href: site.instagramUrl, label: 'Instagram' },
    { href: site.facebookUrl, label: 'Facebook' },
    { href: site.googleReviewsUrl, label: 'Google reviews' },
  ].filter((s) => s.href)

  return (
    <footer className="bg-navy-950 text-white">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-4 text-lg font-bold text-sunset-300">{site.tagline}</p>
          <p className="mt-3 max-w-sm text-sky-100/75">
            Private rides, airport transfers and tours across New Jersey, New York City and beyond — based in {site.city}, {site.region}.
          </p>
          {(contact.phone || contact.whatsapp || contact.email) && (
            <ul className="mt-6 space-y-2 text-sm">
              {contact.phone && (
                <li>
                  <a className={linkClass} href={telHref(contact.phone)}>
                    Call {formatPhoneDisplay(contact.phone)}
                  </a>
                </li>
              )}
              {contact.whatsapp && (
                <li>
                  <a className={linkClass} href={whatsappLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a className={linkClass} href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.hours && <li className="text-sky-100/75">{contact.hours}</li>}
            </ul>
          )}
        </div>

        <FooterColumn title="Ride & explore">
          <li>
            <Link className={linkClass} to="/local-rides">
              Local rides
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/tours">
              Private travel & tours
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/plan-your-trip">
              Plan your trip
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/destinations">
              Destination guide
            </Link>
          </li>
          {services
            .filter((s) => !s.redirectTo)
            .map((s) => (
              <li key={s.slug}>
                <Link className={linkClass} to={`/services/${s.slug}`}>
                  {s.name}
                </Link>
              </li>
            ))}
        </FooterColumn>

        <FooterColumn title="Airports & experiences">
          {airports.map((a) => (
            <li key={a.slug}>
              <Link className={linkClass} to={`/airports/${a.slug}`}>
                {a.shortName} ({a.code})
              </Link>
            </li>
          ))}
          {experiences
            .filter((e) => e.featured)
            .slice(0, 4)
            .map((e) => (
              <li key={e.slug}>
                <Link className={linkClass} to={`/experiences/${e.slug}`}>
                  {e.name}
                </Link>
              </li>
            ))}
        </FooterColumn>

        <FooterColumn title="Company">
          <li>
            <Link className={linkClass} to="/about">
              About us
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/service-areas">
              Service areas
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/faq">
              FAQ
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/contact">
              Contact
            </Link>
          </li>
          <li>
            <Link className={linkClass} to="/book">
              Book a private SUV
            </Link>
          </li>
          {socials.map((s) => (
            <li key={s.label}>
              <a className={linkClass} href={s.href} target="_blank" rel="noopener noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </FooterColumn>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-sm text-sky-100/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} gojerzy. All rights reserved.</p>
          <p className="flex gap-5">
            <Link to="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <span>Photos via Unsplash</span>
          </p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-extrabold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-[0.95rem]">{children}</ul>
    </div>
  )
}
