import type { AfterItem, AfterPlan } from "./plan"

/** Internal category ids. User-entered names are mapped here and never sent out. */
export type AcademyCategoryId =
  | "swim"
  | "piano"
  | "taekwondo"
  | "art"
  | "english"
  | "math"
  | "jumprope"
  | "ballet"
  | "soccer"
  | "coding"
  | "violin"
  | "baduk"
  | "tabletennis"
  | "badminton"
  | "reading"
  | "essay"
  | "science"
  | "default-bag"
  | "default-bottle"
  | "default-pencil"

export type AcademyCategory = {
  id: AcademyCategoryId
  /** Search keywords used only when building the affiliate feed. */
  keywords: string[]
  aliases: string[]
}

const IGNORE_CATEGORIES = new Set(["픽업", "이동", "휴식"])

export const ACADEMY_CATEGORIES: AcademyCategory[] = [
  { id: "swim", keywords: ["어린이 수모", "어린이 수경", "어린이 수영가방", "어린이 수영복", "수영 타월"], aliases: ["수영", "수영장", "스위밍"] },
  { id: "piano", keywords: ["어린이 악보철", "피아노 교본", "피아노 메트로놈", "피아노 의자", "피아노 건반 덮개"], aliases: ["피아노", "음악학원"] },
  { id: "taekwondo", keywords: ["어린이 태권도복", "태권도 띠", "태권도 가방", "태권도 보호대", "어린이 마우스피스"], aliases: ["태권도", "합기도", "유도"] },
  { id: "art", keywords: ["어린이 미술가운", "크레파스", "초등 스케치북", "어린이 물감", "미술 가방"], aliases: ["미술", "그림", "드로잉"] },
  { id: "english", keywords: ["초등 영어 단어장", "초등 영어 문제집", "영어 원서", "초등 영어 사전", "영어 노트"], aliases: ["영어", "잉글리시", "english"] },
  { id: "math", keywords: ["초등 수학 문제집", "연산 문제집", "수학 노트", "초등 수학 익힘", "수학 자"], aliases: ["수학", "연산"] },
  { id: "jumprope", keywords: ["어린이 줄넘기", "스피드 줄넘기", "줄넘기 가방", "어린이 줄넘기 매트", "줄넘기 운동화"], aliases: ["줄넘기"] },
  { id: "ballet", keywords: ["유아 발레복", "발레 슈즈", "발레 가방", "발레 타이즈", "발레 워머"], aliases: ["발레"] },
  { id: "soccer", keywords: ["어린이 축구화", "어린이 축구공", "축구 가방", "어린이 축구 양말", "축구 정강이 보호대"], aliases: ["축구", "풋살"] },
  { id: "coding", keywords: ["초등 코딩 교재", "엔트리 교재", "어린이 타자 연습", "어린이 마우스", "코딩 노트"], aliases: ["코딩", "컴퓨터", "소프트웨어"] },
  { id: "violin", keywords: ["어린이 바이올린 케이스", "바이올린 송진", "바이올린 악보", "바이올린 어깨받침", "바이올린 현"], aliases: ["바이올린", "바이올린학원"] },
  { id: "baduk", keywords: ["어린이 바둑판", "바둑 교재", "바둑알", "바둑 가방", "바둑 시계"], aliases: ["바둑"] },
  { id: "tabletennis", keywords: ["어린이 탁구라켓", "탁구공", "탁구 가방", "탁구 러버", "탁구 케이스"], aliases: ["탁구"] },
  { id: "badminton", keywords: ["어린이 배드민턴 라켓", "배드민턴 셔틀콕", "배드민턴 가방", "배드민턴 그립", "어린이 배드민턴화"], aliases: ["배드민턴", "베드민턴"] },
  { id: "reading", keywords: ["초등 독서록", "초등 필독서", "독서대", "어린이 북마크", "독서 노트"], aliases: ["독서", "책읽기", "도서관"] },
  { id: "essay", keywords: ["초등 논술 교재", "초등 글쓰기", "원고지", "초등 일기장", "글쓰기 노트"], aliases: ["논술", "글쓰기"] },
  { id: "science", keywords: ["초등 과학 실험 키트", "초등 과학 전집", "과학 노트", "어린이 현미경", "과학 실험 가운"], aliases: ["과학", "실험"] },
]

export const DEFAULT_CATEGORIES: AcademyCategory[] = [
  { id: "default-bag", keywords: ["초등 학원가방"], aliases: [] },
  { id: "default-bottle", keywords: ["어린이 물통"], aliases: [] },
  { id: "default-pencil", keywords: ["초등 필통"], aliases: [] },
]

export const ALL_FEED_CATEGORIES: AcademyCategory[] = [...ACADEMY_CATEGORIES, ...DEFAULT_CATEGORIES]

const SUFFIXES = ["학원", "교실", "수업", "센터", "스튜디오", "스쿨", "아카데미", "교습소", "클럽"]

export function normalizeAcademyName(raw: string): string {
  let text = raw.trim().toLowerCase().replace(/\s+/g, "")
  text = text.replace(/[()[\]{}]/g, "")
  for (const suffix of SUFFIXES) {
    if (text.endsWith(suffix) && text.length > suffix.length) {
      text = text.slice(0, -suffix.length)
    }
  }
  return text
}

export function matchAcademyCategory(name: string): AcademyCategoryId | null {
  const normalized = normalizeAcademyName(name)
  if (!normalized) return null
  for (const category of ACADEMY_CATEGORIES) {
    if (category.aliases.some((alias) => normalized.includes(alias.toLowerCase()))) {
      return category.id
    }
  }
  return null
}

function isAcademyLike(item: AfterItem): boolean {
  return !IGNORE_CATEGORIES.has(item.category)
}

/** Category ids for product lookup. Empty means show the default elementary supplies. */
export function academyCategoryIds(after: AfterPlan): AcademyCategoryId[] {
  if (after.skipped) return DEFAULT_CATEGORIES.map((item) => item.id)
  const usable = after.items.filter(isAcademyLike)
  const real = usable.filter((item) => !item.sample)
  const source = real.length > 0 ? real : []
  if (source.length === 0) return DEFAULT_CATEGORIES.map((item) => item.id)

  const ids: AcademyCategoryId[] = []
  for (const item of source) {
    const id = matchAcademyCategory(item.name)
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids.length > 0 ? ids : DEFAULT_CATEGORIES.map((item) => item.id)
}
