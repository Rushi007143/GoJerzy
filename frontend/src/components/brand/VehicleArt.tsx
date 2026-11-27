import type { VehicleId } from '../../config/vehicles'

/** Simple side-profile illustrations — not a specific make or model. */
export function VehicleArt({ type, className }: { type: VehicleId; className?: string }) {
  if (type === 'family_van') {
    return (
      <svg viewBox="0 0 360 140" className={className} role="img" aria-label="Illustration of a family van">
        <ellipse cx="180" cy="124" rx="160" ry="7" fill="#081830" opacity="0.35" />
        <path d="M20 100V48c0-15 9-25 24-25h204c12 0 20 4 28 12l40 30c18 3 30 11 32 22v13Z" fill="#5BB4E5" />
        <path d="M34 34h52v26H30V40c0-3 1-6 4-6Zm62 0h58v26H96Zm68 0h58v26h-58Zm68 0h12c6 0 10 2 15 6l25 20h-52Z" fill="#17305A" />
        <path d="M160 34v62" stroke="#0E2240" strokeOpacity="0.35" strokeWidth="2" />
        <rect x="328" y="76" width="12" height="6" rx="3" fill="#F2711C" />
        <path d="M20 84h320" stroke="#0E2240" strokeOpacity="0.15" strokeWidth="3" />
        <circle cx="86" cy="102" r="22" fill="#081830" />
        <circle cx="86" cy="102" r="9" fill="#E3F2FC" />
        <circle cx="282" cy="102" r="22" fill="#081830" />
        <circle cx="282" cy="102" r="9" fill="#E3F2FC" />
      </svg>
    )
  }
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
