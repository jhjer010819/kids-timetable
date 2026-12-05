import { useEffect, useState } from "react"
import { QUIZ_SECTION_LABEL, QUIZ_SECTION_URL, withQuizSection } from "../quizLink"
import { RELATED_FALLBACK } from "../relatedFallback"

export type RelatedItem = { title: string; url: string; thumb: string | null; desc: string; meta?: string }
export type RelatedEntry = { relatedTools: RelatedItem[]; relatedPosts: RelatedItem[] }

const TOOL_ID = "timetable"
const RELATED_URL = "https://mymallow.cloud/tools/related.json"

const QUIZ_LINK: RelatedItem = {
  title: QUIZ_SECTION_LABEL,
  url: QUIZ_SECTION_URL,
  thumb: "https://mymallow.cloud/logo.png",
  desc: "초등학생이 가볍게 풀어 보는 퀴즈 모음입니다.",
}

function safeHttps(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("https://")
}

function cleanItems(value: unknown, max: number): RelatedItem[] {
  if (!Array.isArray(value)) return []
  const items: RelatedItem[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue
    const item = raw as Record<string, unknown>
    if (typeof item.title !== "string" || !safeHttps(item.url)) continue
    items.push({
      title: item.title,
      url: item.url,
      thumb: safeHttps(item.thumb) ? item.thumb : null,
      desc: typeof item.desc === "string" ? item.desc : "",
      meta: typeof item.meta === "string" ? item.meta : undefined,
    })
    if (items.length >= max) break
  }
  return items
}

function Row({ item, kind }: { item: RelatedItem; kind: "tool" | "post" }) {
  return (
    <a className="rf-row" href={item.url} target="_blank" rel="noopener noreferrer">
      {item.thumb ? (
        <img className={kind === "tool" ? "rf-thumb rf-thumb-tool" : "rf-thumb rf-thumb-post"} src={item.thumb} alt="" loading="lazy" />
      ) : (
        <span className={kind === "tool" ? "rf-thumb rf-thumb-tool" : "rf-thumb rf-thumb-post"} aria-hidden="true" />
      )}
      <span className="rf-text">
        <span className={kind === "tool" ? "rf-name" : "rf-name rf-name-post"}>{item.title}</span>
        {kind === "tool" ? (
          item.desc ? <span className="rf-desc">{item.desc}</span> : null
        ) : item.meta ? (
          <span className="rf-meta">{item.meta}</span>
        ) : null}
      </span>
      {kind === "tool" ? (
        <span className="rf-chevron" aria-hidden="true">
          ›
        </span>
      ) : null}
    </a>
  )
}

/** 메인 사이트가 만든 추천 목록(툴 1~2개, 관련 글 3~4편)을 하단에 보여 준다. */
export function RelatedFooter({ inset = false }: { inset?: boolean }) {
  const [entry, setEntry] = useState<RelatedEntry>(RELATED_FALLBACK)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 5000)
    fetch(RELATED_URL, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: { tools?: Record<string, Partial<RelatedEntry>> }) => {
        const found = data.tools?.[TOOL_ID]
        if (!found) return
        const relatedTools = cleanItems(found.relatedTools, 2).filter((item) => !item.url.includes(window.location.hostname))
        const relatedPosts = cleanItems(found.relatedPosts, 4)
        if (relatedTools.length === 0 && relatedPosts.length === 0) return
        setEntry({ relatedTools, relatedPosts })
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer))
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [])

  const relatedTools = withQuizSection(entry.relatedTools, QUIZ_LINK, entry.relatedPosts)
  if (relatedTools.length === 0 && entry.relatedPosts.length === 0) return null

  return (
    <section className={inset ? "rf rf-inset" : "rf"} aria-labelledby="rf-heading" data-related-footer>
      <h2 id="rf-heading" className="rf-title">
        같이 보면 좋은
      </h2>
      <div className="rf-list">
        {relatedTools.map((item) => (
          <Row key={item.url} item={item} kind="tool" />
        ))}
        {entry.relatedPosts.map((item) => (
          <Row key={item.url} item={item} kind="post" />
        ))}
      </div>
    </section>
  )
}
