import { useMemo } from "react"
import QRCode from "qrcode"
import { QR_LINK } from "../brand"

/** Local QR for the saved image. No external QR service. */
export function ShareQr({ size = 56 }: { size?: number }) {
  const cells = useMemo(() => {
    const qr = QRCode.create(QR_LINK, { errorCorrectionLevel: "M" })
    const n = qr.modules.size
    const marks: { x: number; y: number }[] = []
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        if (qr.modules.get(y, x)) marks.push({ x, y })
      }
    }
    return { n, marks }
  }, [])

  return (
    <svg
      className="sheet-qr"
      width={size}
      height={size}
      viewBox={`0 0 ${cells.n} ${cells.n}`}
      role="img"
      aria-label="초등 시간표 사이트 QR 코드"
    >
      <rect width={cells.n} height={cells.n} fill="#ffffff" />
      {cells.marks.map((cell) => (
        <rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width={1} height={1} fill="#1e293b" />
      ))}
    </svg>
  )
}
