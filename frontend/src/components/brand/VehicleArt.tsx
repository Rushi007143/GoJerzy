/** Simple side-profile illustration of an SUV — not a specific make or model. Shown until the owner uploads a real photo. */
export function VehicleArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 140" className={className} role="img" aria-label="Illustration of an SUV">
      <ellipse cx="160" cy="124" rx="142" ry="7" fill="#081830" opacity="0.35" />
      <path d="M20 100V72c0-9 6-14 16-15l46-4 30-27c5-5 10-6 17-6h102c8 0 13 3 18 9l27 32c20 4 24 12 24 22v17Z" fill="#5BB4E5" />
      <path d="M118 31 97 52h70V31Zm60 0v21h84l-18-19c-2-2-4-2-7-2Z" fill="#17305A" />
      <path d="M172 31v66" stroke="#0E2240" strokeOpacity="0.35" strokeWidth="2" />
      <rect x="288" y="74" width="12" height="6" rx="3" fill="#F2711C" />
      <path d="M20 84h280" stroke="#0E2240" strokeOpacity="0.15" strokeWidth="3" />
      <circle cx="80" cy="102" r="22" fill="#081830" />
      <circle cx="80" cy="102" r="9" fill="#E3F2FC" />
      <circle cx="246" cy="102" r="22" fill="#081830" />
      <circle cx="246" cy="102" r="9" fill="#E3F2FC" />
    </svg>
  )
}
