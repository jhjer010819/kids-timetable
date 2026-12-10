import { useEffect, useState } from "react"
import { AfterSheet, daySummary } from "./ItemSheets"
import { byStart, createAfterItem, afterColor, type AfterItem, type AfterPlan } from "../plan"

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

  function setItems(next: AfterItem[]) {
    onChange({ ...after, items: byStart(next) })
  }

  function patch(id: string, partial: Partial<AfterItem>) {
    setItems(after.items.map((item) => (item.id === id ? { ...item, ...partial } : item)))
  }

  function add() {
    const next = createAfterItem()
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
          {items.length === 0 ? <p className="editor-empty">아직 방과후 일정이 없습니다.</p> : null}
          <ul className="row-list">
            {items.map((item) => {
              const pickup = item.category === "픽업"
              const named = item.name.trim()
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="item-row"
                    data-slot-id={item.id}
                    onClick={() => setOpenId(item.id)}
                  >
                    <span className="item-row-time">{item.startTime}</span>
                    <span className="item-row-bar" style={{ background: afterColor(item.category) }} />
                    <span className="item-row-copy">
                      <span className={named ? "item-row-title" : "item-row-title is-empty"}>
                        {named || item.category}
                      </span>
                      <span className="item-row-sub">
                        {pickup ? item.category : `${item.startTime}–${item.endTime}`}
                        {named && !pickup ? ` · ${item.category}` : ""}
                      </span>
                    </span>
                    <span className="item-row-days">{daySummary(item.days)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="add-row">
            <button type="button" className="add-kind is-after" onClick={add}>
              + 일정 추가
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
            const copy = { ...openItem, id: crypto.randomUUID() }
            setItems([...after.items, copy])
            setCopiedId(copy.id)
            setOpenId(copy.id)
          }}
        />
      ) : null}
    </section>
  )
}
