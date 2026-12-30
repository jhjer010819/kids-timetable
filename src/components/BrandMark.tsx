import { SITE_BRAND } from "../brand"

export function BrandMark() {
  return (
    <>
      <span className="land-mark">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
        </svg>
      </span>
      <span>{SITE_BRAND}</span>
    </>
  )
}
