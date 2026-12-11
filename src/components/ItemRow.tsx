type ItemRowProps = {
  id: string
  startTime: string
  /** Left out for a pin, which happens at one moment. */
  endTime?: string
  color: string
  title: string
  untitled?: boolean
  sub?: string
  days: string
  sample?: boolean
  onOpen: () => void
}

/** One read-only line of a list: tapping it opens the item's sheet. */
export function ItemRow({ id, startTime, endTime, color, title, untitled, sub, days, sample, onOpen }: ItemRowProps) {
  return (
    <li>
      <button
        type="button"
        className={sample ? "item-row is-sample" : "item-row"}
        data-slot-id={id}
        onClick={onOpen}
      >
        <span className="item-row-time">
          <span>{startTime}</span>
          {endTime ? <span className="item-row-end">{endTime}</span> : <span className="item-row-pin">📍</span>}
        </span>
        <span className="item-row-bar" style={{ background: color }} />
        <span className="item-row-copy">
          <span className="item-row-head">
            <span className={untitled ? "item-row-title is-empty" : "item-row-title"}>{title}</span>
            {sample ? <span className="sample-tag">예시</span> : null}
          </span>
          {sub ? <span className="item-row-sub">{sub}</span> : null}
        </span>
        <span className="item-row-days">{days}</span>
      </button>
    </li>
  )
}

export function SampleNote({
  text,
  onClear,
  onKeep,
}: {
  text: string
  onClear?: () => void
  /** Keep the starter items as they are and drop the 예시 marks. */
  onKeep?: () => void
}) {
  return (
    <div className="sample-note">
      <p>
        <span aria-hidden="true">💡</span> {text}
      </p>
      {onKeep ? (
        <button type="button" className="sample-clear is-keep" onClick={onKeep}>
          이대로 쓸게요
        </button>
      ) : null}
      {onClear ? (
        <button type="button" className="sample-clear" onClick={onClear}>
          예시 모두 지우기
        </button>
      ) : null}
    </div>
  )
}
