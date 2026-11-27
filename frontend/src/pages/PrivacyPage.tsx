import { PageHero } from '../components/ui/PageHero'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'

/**
 * Plain-language privacy notice describing what this website actually does.
 * Have it reviewed for your own legal requirements before launch.
 */
export default function PrivacyPage() {
  usePageMeta()
  const { contact } = useSiteSettings()
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Privacy' }]}
        title="Privacy policy"
        intro="What we collect through this website and how we use it."
      />
      <div className="container-page py-16 sm:py-20">
        <div className="prose-gj space-y-8 text-lg">
          <section>
            <h2 className="mb-3 text-2xl text-navy-900">Information you send us</h2>
            <p>
              When you request a ride or send a message, we receive the details you enter: your name, email address, phone number, pickup and destination
              addresses, travel dates and times, passenger and luggage numbers, flight number and any instructions you add.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-2xl text-navy-900">How we use it</h2>
            <p>
              We use this information only to respond to you, check availability, arrange and carry out your ride, and keep you updated about it. We do not sell
              your personal information.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-2xl text-navy-900">WhatsApp and phone</h2>
            <p>
              If you choose “Book through WhatsApp”, your booking details are placed into a WhatsApp message that you review and send yourself. WhatsApp’s own
              privacy policy applies to messages sent through it.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-2xl text-navy-900">Address suggestions</h2>
            <p>
              Address suggestions in our forms are provided by Google Maps Platform. Text you type into address fields is sent to Google to find matching
              places.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-2xl text-navy-900">Your choices</h2>
            <p>
              You can ask us to correct or delete the information we hold about you at any time
              {contact.email ? (
                <>
                  {' '}
                  by emailing{' '}
                  <a className="font-bold text-navy-900 underline" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                </>
              ) : (
                ' through our Contact page'
              )}
              .
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
