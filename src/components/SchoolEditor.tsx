import { useEffect, useState } from "react"
import { SlotSheet, daySummary } from "./ItemSheets"
import { ItemRow, SampleNote } from "./ItemRow"
import { SubjectBoard } from "./SubjectBoard"
import { TimeInput } from "./TimeInput"
import {
  SLOT_TONE,
  activeDays,
  byStart,
  daySubject,
  createSlot,
  duplicateSlot,
  type SchoolPlan,
  type SchoolSlot,
  type SlotKind,
} from "../plan"
import { orderedDays, type DayId } from "../types"

function subjectSummary(slot: SchoolSlot): string {
  const names = activeDays(slot)
    .map((day) => daySubject(slot, day))
    .filter(Boolean)
  return [...new Set(names)].join("·")
}

type SchoolEditorProps = {
  school: SchoolPlan
  onChange: (school: SchoolPlan) => void
  /** A slot (or "arrival") to open, e.g. one tapped on the preview. */
  focusId?: string | null
}

export function SchoolEditor({ school, onChange, focusId = null }: SchoolEditorProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(focusId === "arrival" ? null : focusId)
  useEffect(() => {
    if (!focusId) return
    const target = focusId === "arrival" ? ".arrival-card" : `[data-slot-id="${CSS.escape(focusId)}"]`
    const node = document.querySelector<HTMLElement>(target)
    node?.scrollIntoView({ block: "center" })
    if (focusId === "arrival") node?.querySelector<HTMLInputElement>("input.time-input")?.focus()
  }, [focusId])

  const slots = byStart(school.slots)
  const openSlot = slots.find((slot) => slot.id === openId) ?? null

  function setSlots(next: SchoolSlot[]) {
    onChange({ ...school, slots: byStart(next) })
  }

  function patchSlot(id: string, partial: Partial<SchoolSlot>) {
    setSlots(school.slots.map((slot) => (slot.id === id ? { ...slot, ...partial, sample: false } : slot)))
  }

  function add(kind: SlotKind) {
    const next = createSlot(kind, slots)
    setSlots([...school.slots, next])
    setOpenId(next.id)
  }

  function paintSubject(id: string, day: DayId, subject: string) {
    onChange({
      ...school,
      slots: school.slots.map((slot) => {
        if (slot.id !== id) return slot
        const subjects = { ...(slot.subjects ?? {}) }
        const hasNamed = Object.values(subjects).some((name) => name?.trim())
        if (!hasNamed && slot.subject.trim()) {
          for (const itemDay of slot.days) subjects[itemDay] = slot.subject.trim()
        }
        if (subject) subjects[day] = subject
        else delete subjects[day]
        const days = subject && !slot.days.includes(day) ? orderedDays([...slot.days, day]) : slot.days
        return { ...slot, subjects, subject: "", days, sample: false }
      }),
    })
  }

  return (
    <section className="editor-panel">
      <div className="arrival-card">
        <label className="arrival-field">
          <span>등교</span>
          <TimeInput
            label="등교 시각"
            value={school.arrivalTime}
            onChange={(arrivalTime) => onChange({ ...school, arrivalTime })}
          />
        </label>
        <label className="skip-chip">
          <input
            type="checkbox"
            checked={school.skipped}
            onChange={(event) => onChange({ ...school, skipped: event.target.checked })}
          />
          학교 일정 입력 안 하기
        </label>
      </div>

      {school.skipped ? (
        <p className="editor-note">학교 일정은 시간표에서 빠지고, 방과후만 넣을 수 있습니다.</p>
      ) : (
        <>
          {slots.some((slot) => slot.sample) ? (
            <SampleNote
              text="많이 쓰는 초등 시간표로 채워 뒀어요. 우리 학교 시간과 다르면 눌러서 고쳐 주세요."
              onKeep={() => setSlots(school.slots.map((slot) => ({ ...slot, sample: false })))}
            />
          ) : null}
          {slots.length === 0 ? <p className="editor-empty">아래 버튼으로 교시와 쉬는 시간을 순서대로 넣어 보세요.</p> : null}
          <ul className="row-list">
            {slots.map((slot) => {
              const subject = subjectSummary(slot)
              return (
                <ItemRow
                  key={slot.id}
                  id={slot.id}
                  startTime={slot.startTime}
                  endTime={slot.endTime}
                  color={SLOT_TONE[slot.kind].block}
                  title={slot.label}
                  sub={subject || undefined}
                  days={daySummary(activeDays(slot))}
                  sample={slot.sample}
                  onOpen={() => setOpenId(slot.id)}
                />
              )
            })}
          </ul>

          <div className="add-row">
            <button type="button" className="add-kind is-period" onClick={() => add("period")}>
              + 교시
            </button>
            <button type="button" className="add-kind is-break" onClick={() => add("break")}>
              + 쉬는 시간
            </button>
            <button type="button" className="add-kind is-lunch" onClick={() => add("lunch")}>
              + 점심시간
            </button>
          </div>
          <SubjectBoard
            slots={school.slots}
            onPaint={paintSubject}
            onReset={() => {
              const ok = window.confirm("채운 과목만 지울까요? 교시 시간과 요일은 그대로 둡니다.")
              if (!ok) return
              onChange({
                ...school,
                slots: school.slots.map((slot) => ({ ...slot, subject: "", subjects: {} })),
              })
            }}
          />
        </>
      )}
      {openSlot && !school.skipped ? (
        <SlotSheet
          key={openSlot.id}
          copied={copiedId === openSlot.id}
          slot={openSlot}
          onChange={(partial) => patchSlot(openSlot.id, partial)}
          onClose={() => {
            setOpenId(null)
            setCopiedId(null)
          }}
          onDelete={() => {
            setSlots(school.slots.filter((slot) => slot.id !== openSlot.id))
            setOpenId(null)
          }}
          onDuplicate={() => {
            const copy = duplicateSlot(openSlot, slots)
            setSlots([...school.slots, copy])
            setCopiedId(copy.id)
            setOpenId(copy.id)
          }}
        />
      ) : null}
    </section>
  )
}
