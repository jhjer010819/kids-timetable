import { toBlob, toPng } from "html-to-image"
import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { DOWNLOAD_FALLBACK } from "./brand"
import { CoupangAds } from "./components/CoupangAds"
import { BrandMark } from "./components/BrandMark"
import { PolicyLinks } from "./components/PolicyLinks"
import { SaveModal, type SavePhase } from "./components/SaveModal"
import { SheetLegend, TimetableSheet } from "./components/TimetableSheet"
import { AfterSheet, ArrivalSheet, SlotSheet } from "./components/ItemSheets"
import {
  byStart,
  duplicateSlot,
  invalidPlanItems,
  planHasSample,
  toSheetModel,
  withoutSampleItems,
  type AfterItem,
  type SchoolSlot,
} from "./plan"
import { loadPlan, savePlan } from "./planStorage"
import { copyShareText, shareErrorMessage, shareTimetable } from "./share"
import { PX_PER_MINUTE } from "./time"
import type { EventSource } from "./types"

const captureOptions = {
  pixelRatio: 3,
  backgroundColor: "#ffffff",
  skipFonts: true,
  cacheBust: false,
}

function fileSlug(title: string): string {
  const cleaned = title.trim().replace(/[\\/:*?"<>|]/g, "")
  return cleaned || DOWNLOAD_FALLBACK
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4" />
      <path d="m15.4 6.5-6.8 4" />
    </svg>
  )
}

function isAppleTouchDevice(): boolean {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
}

function usePhoneLayout(): boolean {
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 639px)").matches)
  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)")
    const update = () => setPhone(media.matches)
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return phone
}

function useWideLayout(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches)
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)")
    const update = () => setWide(media.matches)
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return wide
}

function useCompactScale(enabled: boolean, startHour: number, endHour: number): number {
  const [scale, setScale] = useState(PX_PER_MINUTE)
  useEffect(() => {
    if (!enabled) return
    const measure = () => {
      const header = document.querySelector(".preview-compact-head")?.getBoundingClientRect()
      const dock = document.querySelector(".preview-dock")?.getBoundingClientRect()
      const legend = document.querySelector(".preview-legend")?.getBoundingClientRect().height ?? 28
      const sheetChrome = 96
      const top = (header?.bottom ?? 44) + 6
      const bottom = (dock?.top ?? window.innerHeight - 88) - 8
      const available = Math.max(200, bottom - top - legend - sheetChrome)
      const minutes = Math.max(60, (endHour - startHour) * 60)
      setScale(Math.max(0.48, available / minutes))
    }
    measure()
    const frame = window.requestAnimationFrame(measure)
    window.addEventListener("resize", measure)
    window.visualViewport?.addEventListener("resize", measure)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener("resize", measure)
      window.visualViewport?.removeEventListener("resize", measure)
    }
  }, [enabled, startHour, endHour])
  return enabled ? scale : PX_PER_MINUTE
}

export default function Preview() {
  const [params] = useSearchParams()
  const tab = params.get("tab") === "after" ? "after" : "school"
  const [plan, setPlanState] = useState(loadPlan)
  const [editing, setEditing] = useState<EventSource | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const sheet = toSheetModel(plan)
  const invalidItems = invalidPlanItems(plan)
  const phone = usePhoneLayout()
  const wide = useWideLayout()
  const pxPerMinute = useCompactScale(phone, sheet.startHour, sheet.endHour)

  function setPlan(next: typeof plan) {
    setPlanState(next)
    savePlan(next)
  }
  function setSlots(slots: SchoolSlot[]) {
    setPlan({ ...plan, school: { ...plan.school, slots: byStart(slots) } })
  }
  function setItems(items: AfterItem[]) {
    setPlan({ ...plan, after: { ...plan.after, items: byStart(items) } })
  }

  const [saveOpen, setSaveOpen] = useState(false)
  const [savePhase, setSavePhase] = useState<SavePhase>("working")
  const [confirmReady, setConfirmReady] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [shareToast, setShareToast] = useState<string | null>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  const exportLock = useRef(false)
  const shareBlobRef = useRef<Blob | null>(null)
  const iosHint = useMemo(() => isAppleTouchDevice(), [])

  useEffect(() => {
    if (!shareToast) return
    const id = window.setTimeout(() => setShareToast(null), 3500)
    return () => window.clearTimeout(id)
  }, [shareToast])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function renderSheet(source: EventSource) {
    const close = () => {
      setEditing(null)
      setCopiedId(null)
    }
    if (source.tab === "school" && source.id === "arrival") {
      return (
        <ArrivalSheet
          arrivalTime={plan.school.arrivalTime}
          onChange={(arrivalTime) => setPlan({ ...plan, school: { ...plan.school, arrivalTime } })}
          onClose={close}
        />
      )
    }
    if (source.tab === "school") {
      const slots = byStart(plan.school.slots)
      const slot = slots.find((item) => item.id === source.id)
      if (!slot) return null
      return (
        <SlotSheet
          key={slot.id}
          copied={copiedId === slot.id}
          slot={slot}
          onChange={(partial) => setSlots(slots.map((item) => (item.id === slot.id ? { ...item, ...partial, sample: false } : item)))}
          onClose={close}
          onDelete={() => {
            setSlots(slots.filter((item) => item.id !== slot.id))
            close()
          }}
          onDuplicate={() => {
            const copy = duplicateSlot(slot, slots)
            setSlots([...slots, copy])
            setCopiedId(copy.id)
            setEditing({ tab: "school", id: copy.id })
          }}
        />
      )
    }
    const items = plan.after.items
    const item = items.find((row) => row.id === source.id)
    if (!item) return null
    return (
      <AfterSheet
        key={item.id}
        copied={copiedId === item.id}
        item={item}
        onChange={(partial) => setItems(items.map((row) => (row.id === item.id ? { ...row, ...partial, sample: false } : row)))}
        onClose={close}
        onDelete={() => {
          setItems(items.filter((row) => row.id !== item.id))
          close()
        }}
        onDuplicate={() => {
          const copy = { ...item, id: crypto.randomUUID(), sample: false }
          setItems([...items, copy])
          setCopiedId(copy.id)
          setEditing({ tab: "after", id: copy.id })
        }}
      />
    )
  }

  async function captureExport(): Promise<{ blob: Blob; dataUrl: string }> {
    const node = exportRef.current
    if (!node) throw new Error("시간표 이미지를 만들지 못했습니다.")
    node.classList.add("is-capturing")
    try {
      const blob = await toBlob(node, captureOptions)
      if (!blob) throw new Error("시간표 이미지를 만들지 못했습니다.")
      const dataUrl = await toPng(node, captureOptions)
      return { blob, dataUrl }
    } finally {
      node.classList.remove("is-capturing")
    }
  }

  function downloadPng(dataUrl: string) {
    const link = document.createElement("a")
    link.href = dataUrl
    link.download = `${fileSlug(sheet.title)}.png`
    link.click()
  }

  useEffect(() => {
    shareBlobRef.current = null
    const id = window.setTimeout(() => {
      void captureExport()
        .then(({ blob }) => {
          shareBlobRef.current = blob
        })
        .catch(() => undefined)
    }, 400)
    return () => window.clearTimeout(id)
  }, [plan, sheet.title])

  async function askExport() {
    if (saveOpen || sharing || exportLock.current) return
    setExportError(null)
    setConfirmReady(false)
    setSavePhase("working")
    setSaveOpen(true)
    exportLock.current = true
    try {
      const { blob, dataUrl } = await captureExport()
      shareBlobRef.current = blob
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)
      if (!iosHint) downloadPng(dataUrl)
      setSavePhase("done")
      window.setTimeout(() => setConfirmReady(true), 2500)
    } catch {
      setExportError("이미지를 저장하지 못했습니다. 다시 시도해 주세요.")
      setSavePhase("done")
      setConfirmReady(true)
    } finally {
      exportLock.current = false
    }
  }

  function closeSave() {
    if (savePhase === "working") return
    setSaveOpen(false)
    setConfirmReady(false)
    setExportError(null)
  }

  async function shareNow() {
    if (saveOpen || sharing || exportLock.current) return
    setExportError(null)
    setShareToast(null)
    setSharing(true)
    exportLock.current = true
    try {
      let image = shareBlobRef.current ?? undefined
      if (!image) {
        try {
          image = (await captureExport()).blob
          shareBlobRef.current = image
        } catch {
          image = undefined
        }
      }
      const result = await shareTimetable(image)
      if (result === "copied") {
        setShareToast("사이트 URL을 복사했어요. 원하는 곳에 붙여 넣어 공유해 주세요.")
      }
    } catch (error: unknown) {
      const message = shareErrorMessage(error)
      if (message) setExportError(message)
    } finally {
      exportLock.current = false
      setSharing(false)
    }
  }

  const busy = saveOpen || sharing
  const editTo = `/create?tab=${tab}`

  return (
    <div className={phone ? "preview-page is-phone" : "preview-page"}>
      <div className="preview-frame">
        <header className="editor-bar preview-compact-head">
          <Link className="land-brand" to="/">
            <BrandMark />
          </Link>
          <span className="editor-free">100% 무료</span>
        </header>

        <div className="editor-title">
          <h1>이번 주 시간표</h1>
          <p className="preview-tip">칸을 누르면 그 일정을 바로 고칠 수 있어요.</p>
          <div className="title-actions">
            <button type="button" className="pv-btn is-png" disabled={busy} onClick={() => void askExport()}>
              <DownloadIcon />
              <span>PNG 저장</span>
            </button>
            <button type="button" className="pv-btn is-share" disabled={busy} onClick={() => void shareNow()}>
              <ShareIcon />
              <span>{sharing ? "준비 중" : "공유"}</span>
            </button>
          </div>
        </div>

        {exportError && !saveOpen ? <p className="export-error">{exportError}</p> : null}
        {planHasSample(plan) ? (
          <div className="sample-banner" role="status">
            <p>
              <span className="sample-tag">예시</span> 지금 시간표에는 예시 일정이 들어 있습니다. 칸을 눌러 고치거나 빈 시간표로 시작할 수 있어요.
            </p>
            <button type="button" className="sample-clear" onClick={() => setPlan(withoutSampleItems(plan))}>
              빈 시간표로 시작
            </button>
          </div>
        ) : null}
        {invalidItems.length > 0 ? (
          <p className="preview-warn" role="status">
            시간이 잘못된 일정 {invalidItems.length}개가 빠졌어요.{" "}
            <button
              type="button"
              className="preview-warn-fix"
              onClick={() => setEditing({ tab: invalidItems[0].tab, id: invalidItems[0].id })}
            >
              고치기
            </button>
          </p>
        ) : null}
        {sheet.events.length === 0 ? (
          <p className="preview-note">넣은 일정이 없습니다. 편집하기에서 학교나 방과후를 채워 주세요.</p>
        ) : null}

        <div className="preview-layout">
          <div className="preview-main">
            <div className="preview-board">
              <div className="preview-scroll">
                <TimetableSheet
                  title={sheet.title}
                  startHour={sheet.startHour}
                  endHour={sheet.endHour}
                  visibleDays={sheet.visibleDays}
                  events={sheet.events}
                  compact={phone}
                  fit={!phone}
                  pxPerMinute={phone ? pxPerMinute : PX_PER_MINUTE}
                  showLegend={!phone}
                  showTitle={!phone}
                  onSelect={(event) => {
                    if (!event.source || busy) return
                    setEditing(event.source)
                  }}
                />
              </div>
            </div>
            {phone ? <SheetLegend /> : null}
          </div>
          <aside className="preview-side">
            <CoupangAds after={plan.after} limit={wide ? 5 : 3} />
          </aside>
        </div>
        <PolicyLinks />
      </div>

      <div className="export-sheet-host" aria-hidden="true">
        <TimetableSheet
          sheetRef={exportRef}
          title={sheet.title}
          startHour={sheet.startHour}
          endHour={sheet.endHour}
          visibleDays={sheet.visibleDays}
          events={sheet.events}
          showLegend
          showTitle
          showQr
        />
      </div>

      {editing ? renderSheet(editing) : null}

      <div className="preview-dock" hidden={Boolean(editing) || saveOpen}>
        <p className="save-nudge">크게 보려면 이미지로 저장하세요</p>
        <Link className="pv-btn is-edit" to={editTo}>
          <EditIcon />
          <span>수정</span>
        </Link>
        <button type="button" className="pv-btn is-share" disabled={busy} onClick={() => void shareNow()}>
          <ShareIcon />
          <span>{sharing ? "준비 중" : "공유"}</span>
        </button>
        <button type="button" className="pv-btn is-png" disabled={busy} onClick={() => void askExport()}>
          <DownloadIcon />
          <span>이미지 저장</span>
        </button>
      </div>

      <SaveModal
        open={saveOpen}
        phase={savePhase}
        previewUrl={previewUrl}
        iosHint={iosHint}
        confirmReady={confirmReady}
        error={exportError}
        after={plan.after}
        onConfirm={closeSave}
        onCopyLink={() => {
          void copyShareText()
            .then(() => setShareToast("사이트 URL을 복사했어요. 원하는 곳에 붙여 넣어 공유해 주세요."))
            .catch(() => setExportError("사이트 URL을 복사하지 못했어요. 주소창의 링크를 복사해 공유해 주세요."))
        }}
      />
      {shareToast ? (
        <p className="share-toast" role="status">
          {shareToast}
        </p>
      ) : null}
    </div>
  )
}
