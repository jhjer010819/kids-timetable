import { academyCategoryIds, type AcademyCategoryId } from "./academyMatch.ts"
import type { AfterPlan } from "./plan.ts"

export const COUPANG_DISCLOSURE =
  "이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."

const HUB_FEED_URL = "https://mymallow.cloud/affiliate/timetable.json"
const LOCAL_FEED_URL = `${import.meta.env?.BASE_URL ?? "/"}affiliate/timetable.json`

export type CoupangProduct = {
  url: string
  name: string
  image: string
}

export type CoupangFeed = {
  enabled: boolean
  disclosure: string
  categories: Partial<Record<AcademyCategoryId, { products?: CoupangProduct[]; fallback?: { url: string; label?: string } }>>
  defaults?: { products?: CoupangProduct[]; fallback?: { url: string; label?: string } }
}

let feed: CoupangFeed | null = null
let loading: Promise<CoupangFeed | null> | null = null

function isHttps(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("https://")
}

function readProduct(value: unknown): CoupangProduct | null {
  if (!value || typeof value !== "object") return null
  const item = value as Record<string, unknown>
  if (!isHttps(item.url) || typeof item.name !== "string" || !item.name.trim() || !isHttps(item.image)) return null
  return { url: item.url, name: item.name.trim(), image: item.image }
}

function readFeed(value: unknown): CoupangFeed | null {
  if (!value || typeof value !== "object") return null
  const data = value as Record<string, unknown>
  if (data.enabled !== true) return null
  const categories: CoupangFeed["categories"] = {}
  if (data.categories && typeof data.categories === "object") {
    for (const [id, raw] of Object.entries(data.categories as Record<string, unknown>)) {
      if (!raw || typeof raw !== "object") continue
      const entry = raw as Record<string, unknown>
      const products = Array.isArray(entry.products) ? entry.products.map(readProduct).filter((item) => item !== null) : []
      const fallbackRaw = entry.fallback && typeof entry.fallback === "object" ? (entry.fallback as Record<string, unknown>) : null
      const fallback =
        fallbackRaw && isHttps(fallbackRaw.url)
          ? { url: fallbackRaw.url, label: typeof fallbackRaw.label === "string" ? fallbackRaw.label : undefined }
          : undefined
      categories[id as AcademyCategoryId] = { products, fallback }
    }
  }
  const defaultsRaw = data.defaults && typeof data.defaults === "object" ? (data.defaults as Record<string, unknown>) : null
  const defaults = defaultsRaw
    ? {
        products: Array.isArray(defaultsRaw.products)
          ? defaultsRaw.products.map(readProduct).filter((item) => item !== null)
          : [],
        fallback:
          defaultsRaw.fallback && typeof defaultsRaw.fallback === "object" && isHttps((defaultsRaw.fallback as { url?: unknown }).url)
            ? {
                url: (defaultsRaw.fallback as { url: string }).url,
                label:
                  typeof (defaultsRaw.fallback as { label?: unknown }).label === "string"
                    ? (defaultsRaw.fallback as { label: string }).label
                    : undefined,
              }
            : undefined,
      }
    : undefined
  return {
    enabled: true,
    disclosure: typeof data.disclosure === "string" && data.disclosure.trim() ? data.disclosure : COUPANG_DISCLOSURE,
    categories,
    defaults,
  }
}

async function fetchFeed(url: string): Promise<CoupangFeed | null> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 6000)
  try {
    const response = await fetch(url, { cache: "no-cache", signal: controller.signal })
    if (!response.ok) return null
    return readFeed(await response.json())
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}

/** Load the prebuilt affiliate feed once. Failures hide the ads; there is no retry loop. */
export function loadCoupangFeed(): Promise<CoupangFeed | null> {
  if (feed) return Promise.resolve(feed)
  if (!loading) {
    loading = fetchFeed(HUB_FEED_URL)
      .then((hub) => hub ?? fetchFeed(LOCAL_FEED_URL))
      .then((data) => {
        feed = data
        return data
      })
      .catch(() => null)
  }
  return loading
}

function productId(url: string): string | null {
  try {
    const parsed = new URL(url)
    return parsed.searchParams.get("pageKey") || parsed.searchParams.get("productId")
  } catch {
    return null
  }
}

function uniqueProducts(items: CoupangProduct[], limit: number): CoupangProduct[] {
  const seenUrl = new Set<string>()
  const seenId = new Set<string>()
  const seenName = new Set<string>()
  const seenImage = new Set<string>()
  const picked: CoupangProduct[] = []
  for (const item of items) {
    const id = productId(item.url)
    const name = item.name.trim().toLowerCase()
    if (seenUrl.has(item.url) || (id && seenId.has(id)) || seenName.has(name) || seenImage.has(item.image)) continue
    seenUrl.add(item.url)
    if (id) seenId.add(id)
    seenName.add(name)
    seenImage.add(item.image)
    picked.push(item)
    if (picked.length >= limit) break
  }
  return picked
}

export type CoupangPick = {
  disclosure: string
  products: CoupangProduct[]
  fallbacks: { url: string; label: string }[]
}

function fillFromDefaults(products: CoupangProduct[], data: CoupangFeed, limit: number) {
  if (uniqueProducts(products, limit).length >= limit) return
  for (const product of data.defaults?.products ?? []) products.push(product)
}

/** Pick products for the plan. Only internal category ids are used. */
export function pickCoupangProducts(planAfter: AfterPlan, data: CoupangFeed | null, limit = 3): CoupangPick | null {
  if (!data) return null
  const cap = Math.max(1, limit)
  const ids = academyCategoryIds(planAfter)
  const products: CoupangProduct[] = []
  const fallbacks: { url: string; label: string }[] = []

  const take = (id: AcademyCategoryId) => {
    const entry = id.startsWith("default-") ? data.defaults : data.categories[id]
    if (!entry) return
    for (const product of entry.products ?? []) products.push(product)
    if (entry.fallback?.url) {
      fallbacks.push({ url: entry.fallback.url, label: entry.fallback.label || "쿠팡에서 보기" })
    }
  }

  if (ids.every((id) => id.startsWith("default-"))) {
    for (const product of data.defaults?.products ?? []) products.push(product)
    if (data.defaults?.fallback?.url) {
      fallbacks.push({
        url: data.defaults.fallback.url,
        label: data.defaults.fallback.label || "쿠팡에서 초등 준비물 보기",
      })
    }
    for (const id of ids) take(id)
  } else {
    for (const id of ids) take(id)
    const fillBelow = cap >= 5 ? cap : 2
    if (uniqueProducts(products, cap).length < fillBelow) fillFromDefaults(products, data, cap)
  }

  const picked = uniqueProducts(products, cap)
  if (picked.length === 0 && fallbacks.length === 0) return null
  return {
    disclosure: data.disclosure || COUPANG_DISCLOSURE,
    products: picked,
    fallbacks: fallbacks.slice(0, 3),
  }
}
