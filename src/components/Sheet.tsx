import { useEffect, type ReactNode } from "react"
import { createPortal } from "react-dom"

type SheetProps = {
  label: string
  onClose: () => void
  children: ReactNode
  footer: ReactNode
}

/**
 * A bottom sheet over the page: tap outside, press Escape or 완료 to close.
 * Rendered into <body> so no parent stacking context (the preview dock, the timetable
 * with its pins) can draw on top of it.
 */
export function Sheet({ label, onClose, children, footer }: SheetProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return createPortal(
    <div className="item-sheet-backdrop" onClick={onClose}>
      <div
        className="item-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="item-sheet-grab" aria-hidden="true" />
        <div className="item-sheet-body">{children}</div>
        <div className="item-sheet-foot">{footer}</div>
      </div>
    </div>,
    document.body,
  )
}

/** One row of the sheet: an icon on the left, the control on the right. */
export function SheetRow({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
  return (
    <div className="sheet-row">
      <span className="sheet-row-icon" role="img" aria-label={label}>
        {icon}
      </span>
      <div className="sheet-row-main">{children}</div>
    </div>
  )
}
