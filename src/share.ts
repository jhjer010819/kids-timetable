import { SHARE_TEXT, SITE_BRAND, SITE_NAME } from "./brand"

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

export async function copyShareText(): Promise<void> {
  if (!navigator.clipboard?.writeText) {
    throw new Error("사이트 URL을 복사하지 못했어요. 주소창의 링크를 복사해 공유해 주세요.")
  }
  try {
    await navigator.clipboard.writeText(SHARE_TEXT)
  } catch {
    throw new Error("사이트 URL을 복사하지 못했어요. 주소창의 링크를 복사해 공유해 주세요.")
  }
}

/** Share the timetable image with the site link in the text; otherwise share or copy the same text. */
export async function shareTimetable(image?: Blob): Promise<"shared" | "copied"> {
  if (typeof navigator.share === "function") {
    try {
      const file = image ? new File([image], `${SITE_NAME}.png`, { type: "image/png" }) : null
      if (file && canShareFiles(file)) {
        await navigator.share({ files: [file], title: SITE_BRAND, text: SHARE_TEXT })
        return "shared"
      }
      const data = { title: SITE_BRAND, text: SHARE_TEXT }
      if (typeof navigator.canShare !== "function" || navigator.canShare(data)) {
        await navigator.share(data)
        return "shared"
      }
    } catch (error) {
      if (isAbort(error)) throw error
    }
  }

  await copyShareText()
  return "copied"
}
