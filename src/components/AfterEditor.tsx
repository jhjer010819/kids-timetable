import { useEffect, useState } from "react"
import { AfterSheet, daySummary } from "./ItemSheets"
import { ItemRow, SampleNote } from "./ItemRow"
import {
  AFTER_ICON,
  AFTER_LABEL,
  afterColor,
  byStart,
  createAfterItem,
  type AfterCategory,
  type AfterItem,
  type AfterPlan,
} from "../plan"

/** Starting points for an empty list: the name and kind are filled in, only the time is left. */
const QUICK_ADD: { name: string; category: AfterCategory }[] = [
  { name: "태권도", category: "학원" },
  { name: "피아노", category: "학원" },
  { name: "미술", category: "학원" },
  { name: "수영", category: "학원" },
  { name: "영어", category: "학원" },
  { name: "학원 셔틀", category: "픽업" },
  { name: "돌봄교실", category: "돌봄" },
  { name: "방과후 수업", category: "방과후" },
]

type AfterEditorProps = {
  after: AfterPlan
  onChange: (after: AfterPlan) => void
  /** An item to open, e.g. one tapped on the preview. */
  focusId?: string | null
}

export function AfterEditor({ after, onChange, focusId = null }: AfterEditorProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(focusId)
  useEffect(() => {
    if (!focusId) return
    document.querySelector(`[data-slot-id="${CSS.escape(focusId)}"]`)?.scrollIntoView({ block: "center" })
  }, [focusId])

  const items = byStart(after.items)
  const openItem = items.find((item) => item.id === openId) ?? null
  const hasSamples = items.some((item) => item.sample)

  function setItems(next: AfterItem[]) {
    onChange({ ...after, items: byStart(next) })
  }

  function patch(id: string, partial: Partial<AfterItem>) {
    setItems(after.items.map((item) => (item.id === id ? { ...item, ...partial, sample: false } : item)))
  }

  function add(preset?: { name: string; category: AfterCategory }) {
    const next = createAfterItem()
    if (preset) {
      next.name = preset.name
      next.category = preset.category
      if (preset.category === "픽업") next.endTime = next.startTime
    }
    setItems([...after.items, next])
    setOpenId(next.id)
  }

  return (
    <section className="editor-panel">
      <div className="arrival-card">
        <span className="arrival-label">방과후</span>
        <label className="skip-chip">
          <input
            type="checkbox"
            checked={after.skipped}
            onChange={(event) => onChange({ ...after, skipped: event.target.checked })}
          />
          방과후 일정 입력 안 하기
        </label>
      </div>
      {after.skipped ? (
        <p className="editor-note">방과후 일정은 시간표에서 빠집니다.</p>
      ) : (
        <>
          {hasSamples ? (
            <SampleNote
              text="예시 일정이에요. 눌러서 우리 아이 일정으로 바꿔 보세요."
              onClear={() => setItems(after.items.filter((item) => !item.sample))}
            />
          ) : null}

          {items.length === 0 ? (
            <div className="quick-add">
              <p className="quick-add-title">아직 방과후 일정이 없어요. 자주 쓰는 것부터 골라 보세요.</p>
              <div className="quick-add-chips">
                {QUICK_ADD.map((preset) => (
                  <button key={preset.name} type="button" className="quick-chip" onClick={() => add(preset)}>
                    <span aria-hidden="true">{AFTER_ICON[preset.category]}</span> {preset.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ul className="row-list">
              {items.map((item) => {
                const pin = item.category === "픽업"
                const named = item.name.trim()
                return (
                  <ItemRow
                    key={item.id}
                    id={item.id}
                    startTime={item.startTime}
                    endTime={pin ? undefined : item.endTime}
                    color={afterColor(item.category)}
                    title={named || AFTER_LABEL[item.category]}
                    untitled={!named}
                    sub={named ? AFTER_LABEL[item.category] : undefined}
                    days={daySummary(item.days)}
                    sample={item.sample}
                    onOpen={() => setOpenId(item.id)}
                  />
                )
              })}
            </ul>
          )}
          <div className="add-row">
            <button type="button" className="add-kind is-after" onClick={() => add()}>
              + {items.length === 0 ? "직접 입력" : "일정 추가"}
            </button>
          </div>
        </>
      )}

      {openItem && !after.skipped ? (
        <AfterSheet
          key={openItem.id}
          copied={copiedId === openItem.id}
          item={openItem}
          onChange={(partial) => patch(openItem.id, partial)}
          onClose={() => {
            setOpenId(null)
            setCopiedId(null)
          }}
          onDelete={() => {
            setItems(after.items.filter((item) => item.id !== openItem.id))
            setOpenId(null)
          }}
          onDuplicate={() => {
            const copy = { ...openItem, id: crypto.randomUUID(), sample: false }
            setItems([...after.items, copy])
            setCopiedId(copy.id)
            setOpenId(copy.id)
          }}
        />
      ) : null}
    </section>
  )
}
