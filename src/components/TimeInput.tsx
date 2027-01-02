import { useState } from "react"
import { durationCrossesMidnight } from "../plan"
import { parseTimeInput } from "../time"

type TimeInputProps = {
  value: string
  onChange: (value: string) => void
  label: string
}

/** Times typed as complete: 1243, 12:43 or 930 followed by Enter. */
function completeTime(raw: string): string | null {
  const text = raw.trim()
  if (!/^\d{4}$/.test(text) && !/^\d{1,2}:\d{2}$/.test(text)) return null
  return parseTimeInput(text)
}

/**
 * A typed time box that needs no extra taps: once four digits are in it takes
 * the time and jumps to the next time box in the same row (start → end), and
 * after the last one it closes the keyboard.
 */
export function TimeInput({ value, onChange, label }: TimeInputProps) {
  const [draft, setDraft] = useState<string | null>(null)

  function advance(input: HTMLInputElement) {
    const row = input.closest(".time-box, .arrival-card")
    const inputs = row ? [...row.querySelectorAll<HTMLInputElement>("input.time-input")] : []
    const next = inputs[inputs.indexOf(input) + 1]
    if (next) next.focus()
    else input.blur()
  }

  function commit(raw: string) {
    const next = parseTimeInput(raw)
    if (next && next !== value) onChange(next)
    setDraft(null)
  }

  return (
    <input
      className="slot-time time-input"
      type="text"
      inputMode="numeric"
      enterKeyHint="next"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      aria-label={label}
      value={draft ?? value}
      onFocus={(event) => {
        setDraft("")
        event.currentTarget.select()
      }}
      onChange={(event) => {
        const raw = event.target.value
        setDraft(raw)
        const next = completeTime(raw)
        if (!next) return
        if (next !== value) onChange(next)
        setDraft(null)
        advance(event.currentTarget)
      }}
      onBlur={(event) => commit(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return
        event.preventDefault()
        commit(event.currentTarget.value)
        advance(event.currentTarget)
      }}
      placeholder={value}
    />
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
  startTime: string
  onPick: (minutes: number) => void
}

/** One-tap lengths that set the end time from the start time. */
export function DurationChips({ minutes, startTime, onPick }: DurationChipsProps) {
  const blocked = DURATIONS.some((item) => durationCrossesMidnight(startTime, item))
  return (
    <div className="duration-chips" role="group" aria-label="걸리는 시간">
      {DURATIONS.map((item) => {
        const crosses = durationCrossesMidnight(startTime, item)
        return (
          <button
            key={item}
            type="button"
            className={item === minutes ? "duration-chip is-on" : "duration-chip"}
            aria-pressed={item === minutes}
            disabled={crosses}
            title={crosses ? "자정을 넘는 길이는 고를 수 없어요" : undefined}
            onClick={() => onPick(item)}
          >
            {durationLabel(item)}
          </button>
        )
      })}
      {blocked ? <p className="form-error">자정을 넘는 길이는 고를 수 없어요. 종료 시각을 직접 맞춰 주세요.</p> : null}
    </div>
  )
}
