import { useMemo, type CSSProperties, type KeyboardEvent, type RefObject } from "react"
import { SITE_BRAND, SITE_HOST, WATERMARK_SEARCH } from "../brand"
import { ShareQr } from "./ShareQr"
import {
  boardHeight,
  eventIntersectsBoard,
  layoutPointLabels,
  layoutRanges,
  yAt,
  PX_PER_MINUTE,
} from "../time"
import { DAY_LABEL, type DayId, type TimetableEvent } from "../types"

function paintCard(hex: string): CSSProperties {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return { background: "#f8fafc", borderColor: "#e2e8f0", color: "#0f172a" }
  const num = Number.parseInt(match[1], 16)
  const red = (num >> 16) & 255
  const green = (num >> 8) & 255
  const blue = num & 255
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
  const mix = (amount: number) => {
    const channel = (value: number) => Math.round(value + (255 - value) * amount).toString(16).padStart(2, "0")
    return `#${channel(red)}${channel(green)}${channel(blue)}`
  }
  return {
    background: mix(luminance > 0.78 ? 0.12 : 0.7),
    borderColor: mix(luminance > 0.78 ? 0.28 : 0.42),
    color: "#0f172a",
  }
}

type TimetableSheetProps = {
  sheetRef?: RefObject<HTMLDivElement | null>
  title: string
  startHour: number
  endHour: number
  visibleDays: DayId[]
  events: TimetableEvent[]
  onDelete?: (id: string) => void
  /** Called when a block or badge is tapped; makes them tappable on screen. */
  onSelect?: (event: TimetableEvent) => void
  compact?: boolean
  /** On-screen preview: shrink columns so Mon–Fri fit a 768px tablet. Export stays roomy. */
  fit?: boolean
  pxPerMinute?: number
  showLegend?: boolean
  showTitle?: boolean
  showQr?: boolean
}

export function TimetableSheet({
  sheetRef,
  title,
  startHour,
  endHour,
  visibleDays,
  events,
  onDelete,
  onSelect,
  compact = false,
  fit = false,
  pxPerMinute = PX_PER_MINUTE,
  showLegend = true,
  showTitle = true,
  showQr = false,
}: TimetableSheetProps) {
  const tapProps = (event: TimetableEvent) =>
    onSelect && event.source
      ? {
          role: "button" as const,
          tabIndex: 0,
          onClick: () => onSelect(event),
          onKeyDown: (key: KeyboardEvent) => {
            if (key.key === "Enter" || key.key === " ") {
              key.preventDefault()
              onSelect(event)
            }
          },
        }
      : {}
  const height = boardHeight(startHour, endHour, pxPerMinute)
  const badgeBlock = compact ? 28 : 52
  const hours = useMemo(() => {
    const list: number[] = []
    for (let hour = startHour; hour <= endHour; hour += 1) list.push(hour)
    return list
  }, [startHour, endHour])

  const byDay = useMemo(() => {
    const map = new Map<DayId, TimetableEvent[]>()
    for (const day of visibleDays) map.set(day, [])
    for (const event of events) {
      if (eventIntersectsBoard(event, startHour, endHour)) map.get(event.day)?.push(event)
    }
    return map
  }, [events, startHour, endHour, visibleDays])

  const timeCol = compact ? 28 : fit ? 52 : 64
  const dayMin = compact ? 0 : fit ? 96 : 150

  return (
    <div
      className={compact ? "sheet is-compact" : fit ? "sheet is-fit" : "sheet"}
      ref={sheetRef}
      style={
        compact || fit
          ? undefined
          : { minWidth: 96 + visibleDays.length * 150, width: 96 + visibleDays.length * 150 }
      }
    >
      <header className="sheet-head">
        {showTitle ? <h2>{title}</h2> : null}
        <p className="sheet-meta">
          {compact
            ? `${startHour}시 – ${endHour}시`
            : `${String(startHour).padStart(2, "0")}:00 – ${String(endHour).padStart(2, "0")}:00`}
        </p>
      </header>

      <div
        className="grid"
        style={{
          ["--board-h" as string]: `${height}px`,
          gridTemplateColumns: `${timeCol}px repeat(${visibleDays.length}, minmax(${dayMin}px, 1fr))`,
        }}
      >
        <div className="time-col">
          <div className="time-spacer" />
          <div className="time-body" style={{ height }}>
            {hours.map((hour) => (
              <span key={hour} className="time-label" style={{ top: (hour - startHour) * 60 * pxPerMinute }}>
                {compact ? `${hour}시` : `${String(hour).padStart(2, "0")}:00`}
              </span>
            ))}
          </div>
        </div>

        {visibleDays.map((day) => {
          const dayEvents = byDay.get(day) ?? []
          const pointLabels = layoutPointLabels(dayEvents, startHour, endHour, pxPerMinute, badgeBlock)
          const lanes = layoutRanges(dayEvents.filter((event) => event.type === "range"))
          const weekend = day === "Sat" || day === "Sun"
          return (
            <section key={day} className={weekend ? "day-col weekend" : "day-col"} aria-label={DAY_LABEL[day]}>
              <h3 className="day-head">{DAY_LABEL[day]}</h3>
              <div className="day-body" style={{ height }}>
                {hours.map((hour) => (
                  <span
                    key={hour}
                    className="hour-line"
                    style={{ top: (hour - startHour) * 60 * pxPerMinute }}
                  />
                ))}
                {hours.slice(0, -1).map((hour) => (
                  <span
                    key={`${hour}-half`}
                    className="half-line"
                    style={{ top: ((hour - startHour) * 60 + 30) * pxPerMinute }}
                  />
                ))}

                {dayEvents
                  .filter((event) => event.type === "range")
                  .map((event) => {
                    const top = Math.max(0, yAt(event.startTime, startHour, pxPerMinute))
                    const bottom = Math.min(height, yAt(event.endTime, startHour, pxPerMinute))
                    const blockHeight = bottom - top
                    if (blockHeight < 1) return null
                    const tight = !compact && blockHeight < 46
                    const tone = paintCard(event.color)
                    const { lane, lanes: laneCount } = lanes.get(event.id) ?? { lane: 0, lanes: 1 }
                    const split: CSSProperties =
                      laneCount > 1
                        ? {
                            left: `calc(var(--lane-pad) + (100% - 2 * var(--lane-pad)) * ${lane} / ${laneCount})`,
                            width: `calc((100% - 2 * var(--lane-pad)) / ${laneCount} - 2px)`,
                            right: "auto",
                          }
                        : {}
                    return (
                      <article
                        key={event.id}
                        {...tapProps(event)}
                        className={[
                          tight ? "range-card is-compact" : "range-card",
                          laneCount > 1 ? "is-split" : "",
                          onSelect && event.source ? "is-tappable" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        style={{ ...tone, top, height: blockHeight, ...split }}
                        title={`${event.title} ${event.startTime}–${event.endTime}`}
                      >
                        {onDelete ? (
                          <button
                            type="button"
                            className="icon-x only-screen"
                            aria-label={`${event.title} 삭제`}
                            onClick={() => onDelete(event.id)}
                          >
                            ×
                          </button>
                        ) : null}
                        <p className="range-title">{event.title}</p>
                        <p className="range-time">
                          {event.startTime}
                          {compact ? "~" : "–"}
                          <wbr />
                          {event.endTime}
                        </p>
                      </article>
                    )
                  })}

                {dayEvents
                  .filter((event) => event.type === "point")
                  .map((event) => {
                    const placement = pointLabels.get(event.id) ?? {
                      shiftY: 0,
                      align: "start" as const,
                      anchor: "above" as const,
                    }
                    const y = yAt(event.time, startHour, pxPerMinute)
                    return (
                      <div
                        key={event.id}
                        className="point"
                        style={{ top: y, zIndex: 20 + Math.round(y) }}
                      >
                        <span className="point-line" style={{ background: event.color }} />
                        <span className="point-pin" style={{ background: event.color }} />
                        <div
                          {...tapProps(event)}
                          className={[
                            placement.align === "end" ? "point-badge is-end" : "point-badge",
                            onSelect && event.source ? "is-tappable" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          style={{
                            borderColor: event.color,
                            transform:
                              placement.anchor === "above"
                                ? `translateY(calc(-100% + ${placement.shiftY}px))`
                                : `translateY(${placement.shiftY}px)`,
                          }}
                          title={`${event.time} ${event.title}`}
                        >
                          <span className="point-icon" aria-hidden="true">
                            {event.icon}
                          </span>
                          <span className="point-title">{event.title}</span>
                          <span className="point-time">{event.time}</span>
                          {onDelete ? (
                            <button
                              type="button"
                              className="icon-x only-screen"
                              aria-label={`${event.title} 삭제`}
                              onClick={() => onDelete(event.id)}
                            >
                              ×
                            </button>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
              </div>
            </section>
          )
        })}
      </div>

      {showLegend ? (
        <footer className="sheet-foot">
          <div className="sheet-legend">
            <span className="legend">
              <i className="swatch-school" /> 학교 수업
            </span>
            <span className="legend">
              <i className="swatch-lunch" /> 점심시간
            </span>
            <span className="legend">
              <i className="swatch-after" /> 방과후/학원
            </span>
            <span className="legend">
              <i className="swatch-pin" /> 핀 일정 (등교·셔틀·픽드랍)
            </span>
          </div>
        </footer>
      ) : null}

      <div className={showQr ? "sheet-watermark has-qr" : "sheet-watermark"}>
        {showQr ? <ShareQr size={compact ? 44 : 56} /> : null}
        <div className="sheet-watermark-copy">
          <div className="sheet-watermark-row">
            <strong>{SITE_BRAND}</strong>
            <span>{SITE_HOST}</span>
          </div>
          <p className="sheet-watermark-search">{WATERMARK_SEARCH}</p>
        </div>
      </div>
    </div>
  )
}

export function SheetLegend() {
  return (
    <div className="sheet-legend preview-legend">
      <span className="legend">
        <i className="swatch-school" /> 학교 수업
      </span>
      <span className="legend">
        <i className="swatch-lunch" /> 점심시간
      </span>
      <span className="legend">
        <i className="swatch-after" /> 방과후/학원
      </span>
      <span className="legend">
        <i className="swatch-pin" /> 핀 일정 (등교·셔틀·픽드랍)
      </span>
    </div>
  )
}
