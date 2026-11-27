/** "+12015550123" → "(201) 555-0123"; other formats are returned unchanged. */
export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  const us = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits.length === 10 ? digits : null
  if (!us) return phone
  return `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}`
}

/** tel: link that works with E.164 or local formats. */
export function telHref(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+]/g, '')
  return `tel:${cleaned}`
}
