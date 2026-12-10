import { useEffect, useState } from "react"

const HOURS = Array.from({ length: 17 }, (_, index) => index + 6) // 06–22
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5)

const pad = (value: number) => String(value).padStart(2, "0")

function split(value: string): [number, number] {
  const [hour, minute] = value.split(":").map(Number)
  return [Number.isFinite(hour) ? hour : 9, Number.isFinite(minute) ? minute : 0]
}

type TimePickerProps = {
  value: string
  onChange: (value: string) => void
  label: string
}

/**
 * A time button that opens a bottom sheet of hour and minute chips: two taps
 * set a time, with no keyboard and no typing format to remember.
 */
export function TimePicker({ value, onChange, label }: TimePickerProps) {
  const [open, setOpen] = useState(false)
  const [hour, minute] = split(value)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const set = (nextHour: number, nextMinute: number) => onChange(`${pad(nextHour)}:${pad(nextMinute)}`)

  return (
    <>
      <button
        type="button"
        className="time-trigger"
        aria-label={`${label} ${value}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {value}
      </button>
      {open ? (
        <div className="time-sheet-backdrop" onClick={() => setOpen(false)}>
          <div
            className="time-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`${label} 고르기`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="time-sheet-head">
              <span className="time-sheet-label">{label}</span>
              <strong className="time-sheet-value">{value}</strong>
              <button type="button" className="time-sheet-done" onClick={() => setOpen(false)}>
                완료
              </button>
            </div>
            <p className="time-sheet-caption">시</p>
            <div className="time-chips is-hours">
              {HOURS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={item === hour ? "time-chip is-on" : "time-chip"}
                  aria-pressed={item === hour}
                  onClick={() => set(item, minute)}
                >
                  {item < 12 ? `오전 ${item}` : item === 12 ? "낮 12" : `오후 ${item - 12}`}
                </button>
              ))}
            </div>
            <p className="time-sheet-caption">분</p>
            <div className="time-chips is-minutes">
              {MINUTES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={item === minute ? "time-chip is-on" : "time-chip"}
                  aria-pressed={item === minute}
                  onClick={() => {
                    set(hour, item)
                    setOpen(false)
                  }}
                >
                  {pad(item)}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

const DURATIONS = [10, 30, 40, 50, 60, 90, 120]

function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes}분`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours}시간 ${rest}분` : `${hours}시간`
}

type DurationChipsProps = {
  minutes: number
  onPick: (minutes: number) => void
}

/** One-tap lengths that set the end time from the start time. */
export function DurationChips({ minutes, onPick }: DurationChipsProps) {
  return (
    <div className="duration-chips" role="group" aria-label="걸리는 시간">
      {DURATIONS.map((item) => (
        <button
          key={item}
          type="button"
          className={item === minutes ? "duration-chip is-on" : "duration-chip"}
          aria-pressed={item === minutes}
          onClick={() => onPick(item)}
        >
          {durationLabel(item)}
        </button>
      ))}
    </div>
  )
}
