import { CircleAlert, CircleCheck, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { site } from '../config/site'
import { Button, ButtonAnchor } from '../components/ui/Button'
import { PageHero } from '../components/ui/PageHero'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiEnabled, ApiError, sendContactMessage } from '../lib/api'
import { EMAIL_RE, isValidPhone } from '../lib/booking'
import { formatPhoneDisplay, telHref } from '../lib/phone'
import { whatsappLink } from '../lib/whatsapp'

const subjects = ['A ride or airport transfer', 'A private tour', 'Business or event transportation', 'An existing booking', 'Something else']

type Status = { state: 'idle' } | { state: 'sending' } | { state: 'sent' } | { state: 'error'; message: string }

export default function ContactPage() {
  usePageMeta()
  const { contact } = useSiteSettings()
  const methods = [
    contact.phone && { icon: Phone, title: 'Call', value: formatPhoneDisplay(contact.phone), href: telHref(contact.phone), external: false },
    contact.whatsapp && {
      icon: MessageCircle,
      title: 'WhatsApp',
      value: 'Chat with us',
      href: whatsappLink(contact.whatsapp, 'Hello gojerzy! I have a question.'),
      external: true,
    },
    contact.email && { icon: Mail, title: 'Email', value: contact.email, href: `mailto:${contact.email}`, external: false },
  ].filter(Boolean) as { icon: typeof Phone; title: string; value: string; href: string; external: boolean }[]

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
        title="Get in touch"
        intro="Questions about a ride, a tour or an existing booking? Reach us the way that suits you."
      />
      <div className="container-page grid gap-12 py-16 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          {methods.length > 0 && (
            <ul className="space-y-3">
              {methods.map((m) => (
                <li key={m.title}>
                  <a
                    href={m.href}
                    {...(m.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="flex items-center gap-4 rounded-[var(--radius-card)] p-4 ring-1 ring-line transition-colors hover:bg-pavement"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sky-100 text-navy-900">
                      <m.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink-soft">{m.title}</span>
                      <span className="block text-lg font-extrabold text-navy-900">{m.value}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}

          <dl className="mt-8 space-y-6">
            {contact.hours && (
              <div className="flex gap-3">
                <Clock className="mt-1 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                <div>
                  <dt className="font-extrabold text-navy-900">Hours</dt>
                  <dd className="text-ink-soft">{contact.hours}</dd>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
              <div>
                <dt className="font-extrabold text-navy-900">Service area</dt>
                <dd className="text-ink-soft">
                  Based in {site.city}, {site.region}. Serving New Jersey and New York City, with trips to Philadelphia, Connecticut and Washington, DC on
                  request.{' '}
                  <Link to="/service-areas" className="font-bold text-navy-900 underline underline-offset-4">
                    See all areas
                  </Link>
                </dd>
              </div>
            </div>
          </dl>

          <div className="mt-10 rounded-[var(--radius-card)] bg-pavement p-6">
            <h2 className="text-xl">Need a ride?</h2>
            <p className="mt-2 text-ink-soft">The booking form collects everything we need to confirm your trip quickly.</p>
            <Link to="/book" className="mt-4 inline-block font-extrabold text-navy-900 underline decoration-sunset-500 decoration-[3px] underline-offset-4">
              Book your ride
            </Link>
          </div>
        </div>

        <ContactForm email={contact.email} />
      </div>
    </>
  )
}

function ContactForm({ email }: { email: string }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: subjects[0], message: '', company: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status>({ state: 'idle' })

  if (!apiEnabled && !email) return null

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: '' }))
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 2) e.name = 'Enter your name.'
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.'
    if (form.phone.trim() && !isValidPhone(form.phone)) e.phone = 'Enter a valid phone number, or leave it blank.'
    if (form.message.trim().length < 10) e.message = 'Tell us a little more (at least 10 characters).'
    if (form.message.length > 2000) e.message = 'Keep your message under 2,000 characters.'
    return e
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.values(found).some(Boolean)) {
      document.getElementById(`contact-${Object.keys(found).find((k) => found[k])}`)?.focus()
      return
    }
    if (!apiEnabled) {
      const body = `${form.message}\n\n${form.name}${form.phone ? `\n${form.phone}` : ''}`
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Website enquiry: ${form.subject}`)}&body=${encodeURIComponent(body)}`
      return
    }
    setStatus({ state: 'sending' })
    try {
      await sendContactMessage({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), message: form.message.trim() })
      setStatus({ state: 'sent' })
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors)
      setStatus({ state: 'error', message: err instanceof Error ? err.message : 'Your message could not be sent.' })
    }
  }

  if (status.state === 'sent') {
    return (
      <div role="status" className="rounded-[1.5rem] bg-sky-50 p-8 ring-1 ring-sky-200">
        <CircleCheck className="h-10 w-10 text-success" aria-hidden="true" />
        <h2 className="mt-4 text-2xl">Message sent</h2>
        <p className="mt-2 text-ink-soft">
          Thanks, {form.name.split(' ')[0]}. We’ll reply to {form.email} as soon as we can.
        </p>
      </div>
    )
  }

  const field = (k: 'name' | 'email' | 'phone', label: string, type: string, autoComplete: string, optional = false) => (
    <div>
      <label htmlFor={`contact-${k}`} className="field-label">
        {label} {optional && <span className="font-normal text-ink-faint">(optional)</span>}
      </label>
      <input
        id={`contact-${k}`}
        type={type}
        autoComplete={autoComplete}
        value={form[k]}
        onChange={set(k)}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={errors[k] ? `contact-${k}-error` : undefined}
        className="field-input"
      />
      {errors[k] && (
        <p id={`contact-${k}-error`} className="field-error">
          {errors[k]}
        </p>
      )}
    </div>
  )

  return (
    <form onSubmit={submit} noValidate aria-labelledby="contact-form-title" className="rounded-[1.5rem] p-6 ring-1 ring-line sm:p-8">
      <h2 id="contact-form-title" className="text-2xl">
        Send a message
      </h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">{field('name', 'Your name', 'text', 'name')}</div>
        {field('email', 'Email', 'email', 'email')}
        {field('phone', 'Phone', 'tel', 'tel', true)}
        <div className="sm:col-span-2">
          <label htmlFor="contact-subject" className="field-label">
            What’s it about?
          </label>
          <select id="contact-subject" value={form.subject} onChange={set('subject')} className="field-input">
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className="field-label">
            Message
          </label>
          <textarea
            id="contact-message"
            rows={6}
            value={form.message}
            onChange={set('message')}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            className="field-input min-h-36 resize-y"
          />
          {errors.message && (
            <p id="contact-message-error" className="field-error">
              {errors.message}
            </p>
          )}
        </div>
        {/* Spam trap: hidden from people, often filled in by bots */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="contact-company">Company</label>
          <input id="contact-company" tabIndex={-1} autoComplete="off" value={form.company} onChange={set('company')} />
        </div>
      </div>
      {status.state === 'error' && (
        <p role="alert" className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 font-semibold text-danger">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          {status.message}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={status.state === 'sending'} aria-busy={status.state === 'sending'}>
          {status.state === 'sending' ? 'Sending…' : apiEnabled ? 'Send message' : 'Open email app'}
        </Button>
        {!apiEnabled && email && (
          <ButtonAnchor variant="ghost" href={`mailto:${email}`}>
            Or email {email}
          </ButtonAnchor>
        )}
      </div>
    </form>
  )
}
