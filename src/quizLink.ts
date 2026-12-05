export const QUIZ_SECTION_URL = "https://mymallow.cloud/quiz/"
export const QUIZ_SECTION_LABEL = "퀴즈"

type Linkable = { url: string }

/** 퀴즈 모음 주소인지 본다. 개별 퀴즈(/quiz/chosung/ 등)는 포함하지 않는다. */
export function isQuizSectionUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "mymallow.cloud" &&
      parsed.pathname.replace(/\/+$/, "") === "/quiz"
    )
  } catch {
    return false
  }
}

/**
 * 불러온 관련 툴 목록은 순서와 개수를 유지하고, 퀴즈 모음 링크가 없으면 뒤에 붙인다.
 * related.json을 못 불러와도 이 링크는 남는다.
 */
export function withQuizSection<T extends Linkable>(
  tools: readonly T[],
  quiz: T,
  posts: readonly Linkable[] = [],
): T[] {
  const already = [...tools, ...posts].some((item) => isQuizSectionUrl(item.url))
  if (already) return [...tools]
  return [...tools, quiz]
}
