import { toBlob, toPng } from "html-to-image"
import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { presentInterstitial } from "./ads"
import { AdGate } from "./components/AdGate"
import { BrandMark } from "./components/BrandMark"
import { PolicyLinks } from "./components/PolicyLinks"
import { TimetableSheet } from "./components/TimetableSheet"
import { fallbackShare, kakaoKey, sendTimetableFeed, shareErrorMessage, uploadTimetableImage } from "./kakaoShare"
import { AfterSheet, ArrivalSheet, SlotSheet } from "./components/ItemSheets"
import { byStart, duplicateSlot, toSheetModel, type AfterItem, type SchoolSlot } from "./plan"
import { loadPlan, savePlan } from "./planStorage"
import type { EventSource } from "./types"

const captureOptions = {
  pixelRatio: 3,
  backgroundColor: "#ffffff",
  skipFonts: true,
  cacheBust: false,
}

function fileSlug(title: string): string {
  const cleaned = title.trim().replace(/[\\/:*?"<>|]/g, "")
  return cleaned || "kids-timetable"
}

function sharePageUrl(): string {
  return `${window.location.origin}/`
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

function TalkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  )
}

export default function Preview() {
  const [params] = useSearchParams()
  const tab = params.get("tab") === "after" ? "after" : "school"
  const [plan, setPlanState] = useState(loadPlan)
  const [editing, setEditing] = useState<EventSource | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const sheet = toSheetModel(plan)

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
  const [exporting, setExporting] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(3)
  const [saving, setSaving] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [shareToast, setShareToast] = useState<string | null>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const imageUrlRef = useRef<string | null>(null)
  const exportLock = useRef(false)

  useEffect(() => {
    if (!exporting || secondsLeft <= 0) return
    const id = window.setTimeout(() => setSecondsLeft((current) => current - 1), 1000)
    return () => window.clearTimeout(id)
  }, [exporting, secondsLeft])

  useEffect(() => {
    if (!shareToast) return
    const id = window.setTimeout(() => setShareToast(null), 3500)
    return () => window.clearTimeout(id)
  }, [shareToast])

  useEffect(() => {
    if (!exporting || secondsLeft > 0) return
    const node = sheetRef.current
    if (!node || exportLock.current) return

    exportLock.current = true
    setSaving(true)
    node.classList.add("is-capturing")

    toPng(node, captureOptions)
      .then((dataUrl) => {
        const link = document.createElement("a")
        link.href = dataUrl
        link.download = `${fileSlug(sheet.title)}.png`
        link.click()
        setExporting(false)
      })
      .catch(() => {
        setExportError("이미지를 저장하지 못했습니다. 다시 시도해 주세요.")
        setExporting(false)
      })
      .finally(() => {
        node.classList.remove("is-capturing")
        exportLock.current = false
        setSaving(false)
      })
  }, [exporting, secondsLeft, sheet.title])

  useEffect(() => {
    imageUrlRef.current = null
    if (!kakaoKey() || editing) return
    const node = sheetRef.current
    if (!node) return
    let cancelled = false
    const id = window.setTimeout(() => {
      node.classList.add("is-capturing")
      void toBlob(node, captureOptions)
        .then((blob) => (blob ? uploadTimetableImage(blob) : Promise.reject(new Error("empty"))))
        .then((url) => {
          if (!cancelled) imageUrlRef.current = url
        })
        .catch(() => undefined)
        .finally(() => {
          if (!exportLock.current) node.classList.remove("is-capturing")
        })
    }, 500)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [plan, editing])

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

  function askExport() {
    if (exporting || saving || sharing) return
    setExportError(null)
    setSecondsLeft(3)
    setExporting(true)
    void presentInterstitial("save-image")
  }

  function cancelExport() {
    if (saving) return
    setExporting(false)
    setSecondsLeft(3)
  }

  function shareKakao() {
    if (exporting || saving || sharing || exportLock.current) return
    setExportError(null)
    setShareToast(null)
    const pageUrl = sharePageUrl()

    if (!kakaoKey()) {
      const node = sheetRef.current
      setSharing(true)
      const finish = (image?: Blob) =>
        fallbackShare(pageUrl, image)
          .then((result) => {
            if (result === "copied") {
              setShareToast("링크를 복사했어요. 원하는 곳에 붙여 넣어 공유해 주세요.")
            }
          })
          .catch((error: unknown) => {
            if (error instanceof Error && error.name === "AbortError") return
            setExportError(shareErrorMessage(error))
          })
          .finally(() => {
            node?.classList.remove("is-capturing")
            setSharing(false)
          })

      if (!node) {
        void finish()
        return
      }
      node.classList.add("is-capturing")
      void toBlob(node, captureOptions)
        .then((blob) => finish(blob ?? undefined))
        .catch(() => finish())
      return
    }

    const ready = imageUrlRef.current
    if (ready && window.Kakao?.isInitialized()) {
      try {
        sendTimetableFeed(ready, pageUrl)
      } catch (error) {
        setExportError(shareErrorMessage(error))
      }
      return
    }

    const node = sheetRef.current
    if (!node) return
    exportLock.current = true
    setSharing(true)
    node.classList.add("is-capturing")
    void toBlob(node, captureOptions)
      .then((blob) => {
        if (!blob) throw new Error("시간표 이미지를 만들지 못했습니다.")
        return uploadTimetableImage(blob)
      })
      .then((url) => {
        imageUrlRef.current = url
        sendTimetableFeed(url, pageUrl)
      })
      .catch((error: unknown) => setExportError(shareErrorMessage(error)))
      .finally(() => {
        node.classList.remove("is-capturing")
        exportLock.current = false
        setSharing(false)
      })
  }

  const busy = exporting || saving || sharing
  const editTo = `/create?tab=${tab}`

  return (
    <div className="preview-page">
      <div className="preview-frame">
        <header className="editor-bar">
          <Link className="land-brand" to="/">
            <BrandMark />
          </Link>
          <span className="editor-free">100% 무료</span>
        </header>

        <div className="editor-title">
          <h1>이번 주 시간표</h1>
          <p className="preview-tip">칸을 누르면 그 일정을 바로 고칠 수 있어요.</p>
          <div className="title-actions">
            <button type="button" className="pv-btn is-png" disabled={busy} onClick={askExport}>
              <DownloadIcon />
              <span>PNG 저장</span>
            </button>
            <button type="button" className="pv-btn is-kakao" disabled={busy} onClick={shareKakao}>
              <TalkIcon />
              <span>{sharing ? "준비 중" : "카톡 공유"}</span>
            </button>
          </div>
        </div>

        {exportError ? <p className="export-error">{exportError}</p> : null}
        {sheet.events.length === 0 ? (
          <p className="preview-note">넣은 일정이 없습니다. 편집하기에서 학교나 방과후를 채워 주세요.</p>
        ) : null}

        <div className="preview-board">
          <div className="preview-scroll">
            <TimetableSheet
              sheetRef={sheetRef}
              title={sheet.title}
              startHour={sheet.startHour}
              endHour={sheet.endHour}
              visibleDays={sheet.visibleDays}
              events={sheet.events}
              onSelect={(event) => {
                if (!event.source || busy) return
                setEditing(event.source)
              }}
            />
          </div>
        </div>
        <PolicyLinks />
      </div>

      {editing ? renderSheet(editing) : null}

      <div className="preview-dock">
        <Link className="pv-btn is-edit" to={editTo}>
          <EditIcon />
          <span>수정</span>
        </Link>
        <button type="button" className="pv-btn is-kakao" disabled={busy} onClick={shareKakao}>
          <TalkIcon />
          <span>{sharing ? "준비 중" : "카톡 공유"}</span>
        </button>
        <button type="button" className="pv-btn is-png" disabled={busy} onClick={askExport}>
          <DownloadIcon />
          <span>이미지 저장</span>
        </button>
      </div>

      <AdGate open={exporting} secondsLeft={secondsLeft} busy={saving} onCancel={cancelExport} />
      {shareToast ? (
        <p className="share-toast" role="status">
          {shareToast}
        </p>
      ) : null}
    </div>
  )
}
