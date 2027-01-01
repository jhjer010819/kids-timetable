import { useEffect, useState } from "react"
import { COUPANG_DISCLOSURE, loadCoupangFeed, pickCoupangProducts, type CoupangPick } from "../coupang"
import type { AfterPlan } from "../plan"

type CoupangAdsProps = {
  after: AfterPlan
  compact?: boolean
  limit?: number
}

export function CoupangAds({ after, compact = false, limit = 3 }: CoupangAdsProps) {
  const [pick, setPick] = useState<CoupangPick | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadCoupangFeed().then((feed) => {
      if (!cancelled) setPick(pickCoupangProducts(after, feed, limit))
    })
    return () => {
      cancelled = true
    }
  }, [after, limit])

  if (!pick) return null

  return (
    <section className={compact ? "coupang-block is-compact" : "coupang-block"} aria-label="쿠팡 파트너스 광고">
      <p className="coupang-kicker">광고</p>
      {pick.products.length > 0 ? (
        <ul className="coupang-list">
          {pick.products.map((product) => (
            <li key={product.url}>
              <a
                className="coupang-card"
                href={product.url}
                target="_blank"
                rel="sponsored noopener"
                aria-label={`${product.name} (쿠팡 파트너스 광고, 새 창)`}
              >
                <img
                  className="coupang-card-img"
                  src={product.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer-when-downgrade"
                  width={72}
                  height={72}
                  onError={(event) => {
                    event.currentTarget.style.visibility = "hidden"
                  }}
                />
                <span className="coupang-card-name">{product.name}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="coupang-fallback">
          {pick.fallbacks.map((item) => (
            <li key={item.url}>
              <a href={item.url} target="_blank" rel="sponsored noopener">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="coupang-disclosure">{pick.disclosure || COUPANG_DISCLOSURE}</p>
    </section>
  )
}
