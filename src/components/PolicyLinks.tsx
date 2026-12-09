const HUB = "https://mymallow.cloud"

const LINKS = [
  { href: `${HUB}/about/`, label: "소개" },
  { href: `${HUB}/privacy/`, label: "개인정보처리방침" },
  { href: `${HUB}/terms/`, label: "이용약관" },
  { href: `${HUB}/contact/`, label: "문의" },
]

/** 마이멜로 본 사이트의 운영 정보와 정책 페이지 링크. 광고가 붙는 모든 화면에서 닿을 수 있어야 한다. */
export function PolicyLinks() {
  return (
    <nav className="policy-links" aria-label="운영 정보">
      <p className="policy-links__by">
        운영 <a href={`${HUB}/`}>마이멜로 (MyMallow)</a>
      </p>
      <ul>
        {LINKS.map((link) => (
          <li key={link.href}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
