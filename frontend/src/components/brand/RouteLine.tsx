import { cn } from '../../lib/cn'

/**
 * Vertical route connector used between pickup and destination fields:
 * a start dot, a dashed road and an orange destination pin.
 * `animate` draws the road once on page load (respects reduced motion).
 */
export function RouteConnector({ animate = false, className }: { animate?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true" className={cn('w-5', className)}>
      <line
        x1="10"
        y1="12"
        x2="10"
        y2="84"
        stroke="#9fb3cc"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="1 6"
        vectorEffect="non-scaling-stroke"
        className={animate ? 'animate-route-draw' : undefined}
        style={animate ? ({ ['--route-length' as string]: 90 } as React.CSSProperties) : undefined}
        pathLength={animate ? 90 : undefined}
      />
    </svg>
  )
}

export function StartDot({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('grid h-5 w-5 place-items-center rounded-full bg-sky-100 ring-2 ring-sky-500', className)}>
      <span className="h-2 w-2 rounded-full bg-navy-900" />
    </span>
  )
}

export function EndPin({ className, animate = false }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 20 24" aria-hidden="true" className={cn('h-6 w-5', animate && 'animate-pin-drop', className)}>
      <path d="M10 1a8 8 0 0 1 8 8c0 5.6-8 13.5-8 13.5S2 14.6 2 9a8 8 0 0 1 8-8Z" fill="#F2711C" />
      <circle cx="10" cy="9" r="3" fill="#0E2240" />
    </svg>
  )
}

/** Wide decorative route for banners: a dashed road winding to a pin. */
export function RouteBanner({ className, pin = '#F2711C', pinDot = '#0E2240' }: { className?: string; pin?: string; pinDot?: string }) {
  return (
    <svg viewBox="0 0 600 110" fill="none" aria-hidden="true" className={className}>
      <path d="M10 96C80 90 106 36 178 34S270 86 348 84 450 40 540 44" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 12" />
      <circle cx="10" cy="96" r="7" fill="#fff" />
      <circle cx="10" cy="96" r="3" fill="#0E2240" />
      <path d="M540 44C532 34 524 25 524 15a16 16 0 1 1 32 0c0 10-8 19-16 29Z" fill={pin} />
      <circle cx="540" cy="15" r="6" fill={pinDot} />
    </svg>
  )
}
