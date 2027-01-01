import { useEffect } from "react"
import { CoupangAds } from "./CoupangAds"
import type { AfterPlan } from "../plan"

export type SavePhase = "working" | "done"

type SaveModalProps = {
  open: boolean
  phase: SavePhase
  previewUrl: string | null
  iosHint: boolean
  confirmReady: boolean
  error: string | null
  after: AfterPlan
  onConfirm: () => void
  onCopyLink: () => void
}

export function SaveModal({ open, phase, previewUrl, iosHint, confirmReady, error, after, onConfirm, onCopyLink }: SaveModalProps) {
  useEffect(() => {
    if (!open) return
    document.body.classList.add("is-overlay-open")
    return () => document.body.classList.remove("is-overlay-open")
  }, [open])

  if (!open) return null

  return (
    <div className="ad-backdrop">
      <div className="save-card" role="dialog" aria-modal="true" aria-labelledby="save-title">
        {phase === "working" ? (
          <>
            <h2 id="save-title">이미지를 만들고 있어요</h2>
            <p className="ad-copy">시간표 파일을 준비하고 있습니다.</p>
            <div className="ad-progress is-busy" aria-hidden="true">
              <span />
            </div>
          </>
        ) : (
          <>
            <div className="save-card-body">
              <h2 id="save-title" className="save-done">
                ✓ 저장 완료
              </h2>
              {error ? <p className="export-error">{error}</p> : null}
              {iosHint && previewUrl ? (
                <div className="save-preview">
                  <img src={previewUrl} alt="저장한 시간표 미리보기" />
                  <p>이미지를 길게 눌러 ‘사진에 저장’을 선택해 주세요.</p>
                </div>
              ) : (
                <p className="ad-copy">시간표 이미지가 저장되었습니다.</p>
              )}
              <CoupangAds after={after} compact />
            </div>
            <div className="save-card-foot">
              <button type="button" className="btn-ghost save-copy" onClick={onCopyLink} aria-label="사이트 URL 공유하기">
                사이트 URL 공유하기
              </button>
              <button type="button" className="btn-primary save-confirm" onClick={onConfirm} disabled={!confirmReady}>
                확인
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
