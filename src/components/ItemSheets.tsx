import { DayToggles } from "./DayToggles"
import { Sheet, SheetRow } from "./Sheet"
import { DurationChips, TimeInput } from "./TimeInput"
import { addMinutes, toMinutes } from "../time"
import { DAY_LABEL, WEEKDAYS, orderedDays, type DayId } from "../types"
import {
  AFTER_CATEGORIES,
  AFTER_LABEL,
  SLOT_TONE,
  activeDays,
  afterColor,
  isValidRange,
  rangeProblem,
  type AfterItem,
  type SchoolSlot,
} from "../plan"

export function daySummary(days: readonly DayId[]): string {
  const ordered = orderedDays(days)
  const weekdays = ordered.length === WEEKDAYS.length && WEEKDAYS.every((day, index) => day === ordered[index])
  if (weekdays) return "매일"
  return ordered.map((day) => DAY_LABEL[day]).join("·")
}

/** Moving the start keeps the length, so a 1-hour class stays 1 hour. */
function shiftedEnd(oldStart: string, oldEnd: string, newStart: string, fallback: number): string {
  const length = toMinutes(oldEnd) - toMinutes(oldStart)
  return addMinutes(newStart, length > 0 ? length : fallback)
}

type SheetActions = {
  /** Set right after 복사해서 하나 더, so the person can see they are on the copy. */
  copied?: boolean
  onDelete: () => void
  onDuplicate: () => void
  onClose: () => void
}

function CopiedNote({ copied }: { copied?: boolean }) {
  if (!copied) return null
  return (
    <p className="sheet-copied" role="status">
      ✓ 복사했어요. 지금 보는 건 <strong>새 일정</strong>이에요. 요일이나 시간을 바꿔 주세요.
    </p>
  )
}

function SheetFooter({ onDelete, onDuplicate, onClose, doneDisabled = false }: SheetActions & { doneDisabled?: boolean }) {
  return (
    <>
      <button
        type="button"
        className="sheet-btn is-delete"
        onClick={() => {
          if (window.confirm("이 일정을 지울까요?")) onDelete()
        }}
      >
        삭제
      </button>
      <button type="button" className="sheet-btn" onClick={onDuplicate}>
        복사해서 하나 더
      </button>
      <button type="button" className="sheet-btn is-done" onClick={onClose} disabled={doneDisabled}>
        완료
      </button>
    </>
  )
}

type AfterSheetProps = SheetActions & {
  item: AfterItem
  onChange: (partial: Partial<AfterItem>) => void
}

export function AfterSheet({ item, onChange, ...actions }: AfterSheetProps) {
  const pickup = item.category === "픽업"
  const problem = pickup ? null : rangeProblem(item.startTime, item.endTime)
  return (
    <Sheet
      label="방과후 일정 편집"
      onClose={actions.onClose}
      closeDisabled={Boolean(problem)}
      footer={<SheetFooter {...actions} doneDisabled={Boolean(problem)} />}
    >
      <div className="sheet-title-row">
        <span className="sheet-dot" style={{ background: afterColor(item.category) }} aria-hidden="true" />
        <input
          className="sheet-name"
          aria-label="이름"
          placeholder={pickup ? "이름 (예: 학원 셔틀 탑승)" : "이름 (예: 태권도)"}
          value={item.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
        <select
          className="sheet-kind"
          aria-label="종류"
          value={item.category}
          onChange={(event) => {
            const category = event.target.value as AfterItem["category"]
            if (category === "픽업") onChange({ category, endTime: item.startTime })
            else if (!isValidRange(item.startTime, item.endTime))
              onChange({ category, endTime: addMinutes(item.startTime, 60) })
            else onChange({ category })
          }}
        >
          {AFTER_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {AFTER_LABEL[category]}
            </option>
          ))}
        </select>
      </div>
      <CopiedNote copied={actions.copied} />

      <SheetRow icon="🕐" label="시간">
        <span className="time-box">
          <TimeInput
            label={pickup ? "시간" : "시작"}
            value={item.startTime}
            onChange={(startTime) =>
              onChange(
                pickup
                  ? { startTime, endTime: startTime }
                  : { startTime, endTime: shiftedEnd(item.startTime, item.endTime, startTime, 60) },
              )
            }
          />
          {pickup ? null : (
            <>
              <span className="time-dash" aria-hidden="true">
                →
              </span>
              <TimeInput label="종료" value={item.endTime} onChange={(endTime) => onChange({ endTime })} />
            </>
          )}
        </span>
        {pickup ? null : (
          <DurationChips
            minutes={toMinutes(item.endTime) - toMinutes(item.startTime)}
            startTime={item.startTime}
            onPick={(length) => onChange({ endTime: addMinutes(item.startTime, length) })}
          />
        )}
        {problem ? <p className="form-error">{problem} 시간을 고친 뒤에 완료할 수 있어요.</p> : null}
      </SheetRow>

      <SheetRow icon="📅" label="요일">
        <DayToggles bare days={item.days} onChange={(days) => onChange({ days })} />
      </SheetRow>
    </Sheet>
  )
}

const KIND_LABEL: Record<SchoolSlot["kind"], string> = { period: "교시", break: "쉬는 시간", lunch: "점심시간" }

type SlotSheetProps = SheetActions & {
  slot: SchoolSlot
  onChange: (partial: Partial<SchoolSlot>) => void
}

export function SlotSheet({ slot, onChange, ...actions }: SlotSheetProps) {
  const problem = rangeProblem(slot.startTime, slot.endTime)
  return (
    <Sheet
      label="학교 일정 편집"
      onClose={actions.onClose}
      closeDisabled={Boolean(problem)}
      footer={<SheetFooter {...actions} doneDisabled={Boolean(problem)} />}
    >
      <div className="sheet-title-row">
        <span className="sheet-dot" style={{ background: SLOT_TONE[slot.kind].block }} aria-hidden="true" />
        <input
          className="sheet-name"
          aria-label="이름"
          placeholder={KIND_LABEL[slot.kind]}
          value={slot.label}
          onChange={(event) => onChange({ label: event.target.value })}
        />
        <span className="sheet-kind-tag">{KIND_LABEL[slot.kind]}</span>
      </div>
      <CopiedNote copied={actions.copied} />

      <SheetRow icon="🕐" label="시간">
        <span className="time-box">
          <TimeInput
            label="시작"
            value={slot.startTime}
            onChange={(startTime) =>
              onChange({ startTime, endTime: shiftedEnd(slot.startTime, slot.endTime, startTime, 40) })
            }
          />
          <span className="time-dash" aria-hidden="true">
            →
          </span>
          <TimeInput label="종료" value={slot.endTime} onChange={(endTime) => onChange({ endTime })} />
        </span>
        <DurationChips
          minutes={toMinutes(slot.endTime) - toMinutes(slot.startTime)}
          startTime={slot.startTime}
          onPick={(length) => onChange({ endTime: addMinutes(slot.startTime, length) })}
        />
        {problem ? <p className="form-error">{problem} 시간을 고친 뒤에 완료할 수 있어요.</p> : null}
      </SheetRow>

      <SheetRow icon="📅" label="요일">
        <DayToggles
          bare
          days={activeDays(slot)}
          onChange={(days) => {
            const subjects = { ...(slot.subjects ?? {}) }
            for (const key of Object.keys(subjects) as DayId[]) {
              if (!days.includes(key)) delete subjects[key]
            }
            onChange({ days, subjects, subject: "" })
          }}
        />
      </SheetRow>
    </Sheet>
  )
}

type ArrivalSheetProps = {
  arrivalTime: string
  onChange: (arrivalTime: string) => void
  onClose: () => void
}

export function ArrivalSheet({ arrivalTime, onChange, onClose }: ArrivalSheetProps) {
  return (
    <Sheet
      label="등교 시각 편집"
      onClose={onClose}
      footer={
        <button type="button" className="sheet-btn is-done" onClick={onClose}>
          완료
        </button>
      }
    >
      <div className="sheet-title-row">
        <span className="sheet-dot" style={{ background: "#f0346e" }} aria-hidden="true" />
        <strong className="sheet-name is-static">등교</strong>
      </div>
      <SheetRow icon="🕐" label="시간">
        <span className="time-box">
          <TimeInput label="등교 시각" value={arrivalTime} onChange={onChange} />
        </span>
      </SheetRow>
    </Sheet>
  )
}
