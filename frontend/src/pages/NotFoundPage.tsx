import { ButtonLink } from '../components/ui/Button'
import { PageHero } from '../components/ui/PageHero'
import { usePageMeta } from '../hooks/usePageMeta'

export default function NotFoundPage() {
  usePageMeta({ noindex: true, title: 'Page not found | gojerzy' })
  return (
    <PageHero title="This road doesn’t go anywhere" intro="The page you’re looking for has moved or never existed. Try one of these instead.">
      <div className="flex flex-wrap gap-3">
        <ButtonLink to="/" size="lg">
          Go to the homepage
        </ButtonLink>
        <ButtonLink to="/book" size="lg" variant="outline-light">
          Book your ride
        </ButtonLink>
      </div>
    </PageHero>
  )
}
