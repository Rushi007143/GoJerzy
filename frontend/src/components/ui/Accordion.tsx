import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

/** Native <details> accordion — keyboard and screen-reader friendly without extra JS. */
export function AccordionItem({ question, children, defaultOpen = false }: { question: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="group border-b border-line" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-left text-lg font-bold text-navy-900 [&::-webkit-details-marker]:hidden">
        <span>{question}</span>
        <ChevronDown aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-ink-faint transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="prose-gj pb-6 -mt-1">{children}</div>
    </details>
  )
}
