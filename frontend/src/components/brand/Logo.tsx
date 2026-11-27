import { cn } from '../../lib/cn'

/** gojerzy mark: a road curving toward an orange destination dot. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={cn('h-9 w-9 shrink-0', className)}>
      <rect width="36" height="36" rx="9" fill="#0E2240" />
      <path
        d="M8 28.5c3.5-1 6-3.6 7.2-7.4 1.4-4.4 4.6-8.2 11.8-9.6"
        fill="none"
        stroke="#5BB4E5"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="0.1 5.2"
      />
      <circle cx="8" cy="28.5" r="2.6" fill="#fff" />
      <path d="M27.5 5.6a4.6 4.6 0 0 1 4.6 4.6c0 3.4-4.6 7.8-4.6 7.8s-4.6-4.4-4.6-7.8a4.6 4.6 0 0 1 4.6-4.6Z" fill="#F2711C" />
      <circle cx="27.5" cy="10.2" r="1.7" fill="#0E2240" />
    </svg>
  )
}

export function Logo({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={tone === 'light' ? 'ring-1 ring-white/25 rounded-[9px]' : undefined} />
      <span className={cn('text-[1.6rem] leading-none font-black tracking-[-0.045em]', tone === 'light' ? 'text-white' : 'text-navy-900')}>gojerzy</span>
    </span>
  )
}
