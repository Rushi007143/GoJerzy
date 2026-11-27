import { MessageCircle, Phone } from 'lucide-react'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { formatPhoneDisplay, telHref } from '../../lib/phone'
import { whatsappLink } from '../../lib/whatsapp'
import { ButtonAnchor, type ButtonVariant } from '../ui/Button'

/** WhatsApp and Call buttons — each only renders when its contact detail is configured. */
export function ContactButtons({
  whatsappText = 'Hello gojerzy! I have a question about a ride.',
  callVariant = 'outline',
  size = 'md',
  className,
  showNumber = false,
}: {
  whatsappText?: string
  callVariant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showNumber?: boolean
}) {
  const { contact } = useSiteSettings()
  if (!contact.whatsapp && !contact.phone) return null
  return (
    <div className={className ?? 'flex flex-wrap gap-3'}>
      {contact.whatsapp && (
        <ButtonAnchor
          variant="whatsapp"
          size={size}
          href={whatsappLink(contact.whatsapp, whatsappText)}
          target="_blank"
          rel="noopener noreferrer"
          icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
        >
          WhatsApp us
        </ButtonAnchor>
      )}
      {contact.phone && (
        <ButtonAnchor variant={callVariant} size={size} href={telHref(contact.phone)} icon={<Phone className="h-5 w-5" aria-hidden="true" />}>
          {showNumber ? formatPhoneDisplay(contact.phone) : 'Call us'}
        </ButtonAnchor>
      )}
    </div>
  )
}
