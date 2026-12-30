import { SITE_NAME, SITE_URL } from "./brand"

const SHARE_TITLE = SITE_NAME

function isAbort(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError"
}

export function shareErrorMessage(error: unknown): string {
  if (isAbort(error)) return ""
  return "공유하지 못했습니다. 잠시 후 다시 시도해 주세요."
}

function canShareFiles(file: File): boolean {
  if (typeof navigator.canShare !== "function") return false
  try {
    return navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}

/** Share the timetable image when the browser allows files; otherwise share or copy the site URL. */
export async function shareTimetable(pageUrl: string, image?: Blob): Promise<"shared" | "copied"> {
  const url = pageUrl || SITE_URL

  if (typeof navigator.share === "function") {
    try {
      const file = image ? new File([image], `${SITE_NAME}.png`, { type: "image/png" }) : null
      if (file && canShareFiles(file)) {
        await navigator.share({ files: [file], title: SHARE_TITLE })
        return "shared"
      }
      const data = { title: SHARE_TITLE, url }
      if (typeof navigator.canShare !== "function" || navigator.canShare(data)) {
        await navigator.share(data)
        return "shared"
      }
    } catch (error) {
      if (isAbort(error)) throw error
    }
  }

  if (!navigator.clipboard?.writeText) {
    throw new Error("링크를 복사하지 못했어요. 주소창의 링크를 복사해 공유해 주세요.")
  }
  try {
    await navigator.clipboard.writeText(url)
  } catch {
    throw new Error("링크를 복사하지 못했어요. 주소창의 링크를 복사해 공유해 주세요.")
  }
  return "copied"
}

export function sharePageUrl(): string {
  return `${window.location.origin}/`
}
