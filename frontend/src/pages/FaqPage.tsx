import { faqCategoryLabels, faqs, type FaqCategory } from '../content/faqs'
import { AccordionItem } from '../components/ui/Accordion'
import { CtaPanel } from '../components/ui/CtaPanel'
import { PageHero } from '../components/ui/PageHero'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'

export default function FaqPage() {
  usePageMeta()
  const { policies } = useSiteSettings()
  const categories = Object.keys(faqCategoryLabels) as FaqCategory[]
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]}
        title="Frequently asked questions"
        intro="Airport pickups, luggage, families, changes, payment and tours — the things riders ask us most."
      />
      <div className="container-page grid gap-12 py-16 sm:py-20 lg:grid-cols-[16rem_1fr] lg:gap-16">
        <nav aria-label="FAQ topics" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
            {categories.map((c) => (
              <li key={c}>
                <a
                  href={`#${c}`}
                  className="block rounded-full bg-pavement px-4 py-2 text-sm font-bold text-navy-900 hover:bg-sky-100 lg:rounded-lg lg:bg-transparent lg:px-3"
                >
                  {faqCategoryLabels[c]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-14">
          {categories.map((c) => (
            <section key={c} id={c} aria-labelledby={`${c}-title`}>
              <h2 id={`${c}-title`} className="text-2xl">
                {faqCategoryLabels[c]}
              </h2>
              <div className="mt-4 border-t border-line">
                {faqs
                  .filter((f) => f.category === c)
                  .map((f) => (
                    <AccordionItem key={f.id} question={f.question}>
                      <p>{f.answer(policies)}</p>
                    </AccordionItem>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <div className="container-page pb-16 sm:pb-24">
        <CtaPanel title="Still have a question?" text="Message us on WhatsApp, give us a call or send a request — we’re happy to help you plan." />
      </div>
    </>
  )
}
