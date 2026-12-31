import type { ReactNode, SVGProps } from "react"
import { Link } from "react-router-dom"
import { BrandMark } from "./components/BrandMark"
import { RelatedFooter } from "./components/RelatedFooter"
import { PolicyLinks } from "./components/PolicyLinks"
import { SITE_NAME, SITE_OPERATOR } from "./brand"

const BENEFITS = [
  { icon: "zap", label: "3초 만에 생성", tone: "amber" },
  { icon: "message", label: "이미지 공유 가능", tone: "emerald" },
  { icon: "shield", label: "회원가입 없이 사용", tone: "indigo" },
] as const

const USES = [
  {
    title: "요일마다 다른 학원·셔틀 시간",
    body: "월요일은 태권도, 화·목은 미술처럼 요일마다 바뀌는 일정을 요일별 칸에 나누어 한눈에 봅니다.",
  },
  {
    title: "아이 방에 붙여 두는 시간표",
    body: "이미지로 저장해 프린트하면 아이가 스스로 시간을 보고 움직이는 데 도움이 됩니다.",
  },
  {
    title: "가족과 함께 보는 일정",
    body: "시간표 이미지나 링크를 보내 픽업 시간과 학원 일정을 가족과 같이 확인합니다.",
  },
] as const

const STEPS = [
  "학교 탭에서 등교 시각과 교시·쉬는 시간·점심시간을 맞춥니다. 기본 시간표가 들어 있어 바뀐 부분만 고치면 됩니다.",
  "방과후 탭에서 학원, 돌봄, 픽업 같은 일정을 넣고 요일을 고릅니다. 시간은 숫자로 입력합니다. 예: 1430 또는 14:30.",
  "미리보기에서 한 장으로 정리된 시간표를 확인하고, 고칠 칸은 눌러서 바로 수정합니다.",
  "이미지로 저장하거나 공유합니다. 입력한 내용은 이 기기 브라우저에만 저장됩니다.",
] as const

function Icon({ name, ...props }: { name: string } & SVGProps<SVGSVGElement>) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  }
  if (name === "calendar") {
    return (
      <svg {...common}>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M3 10h18" />
      </svg>
    )
  }
  if (name === "sparkles") {
    return (
      <svg {...common}>
        <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
        <path d="M20 3v4" />
        <path d="M22 5h-4" />
        <path d="M4 17v2" />
        <path d="M5 18H3" />
      </svg>
    )
  }
  if (name === "arrow") {
    return (
      <svg {...common}>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>
    )
  }
  if (name === "zap") {
    return (
      <svg {...common} fill="currentColor" stroke="none">
        <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
      </svg>
    )
  }
  if (name === "message") {
    return (
      <svg {...common} fill="currentColor" stroke="none">
        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      </svg>
    )
  }
  if (name === "shield") {
    return (
      <svg {...common} fill="currentColor" stroke="none">
        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
        <path d="m9 12 2 2 4-4" stroke="#fff" strokeWidth="2" fill="none" />
      </svg>
    )
  }
  return (
    <svg {...common} fill="currentColor" stroke="currentColor">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function StartLink({ children, className }: { children: ReactNode; className: string }) {
  return (
    <Link className={className} to="/create">
      <span>{children}</span>
      <Icon name="arrow" className="land-arrow" />
    </Link>
  )
}

export default function Landing() {
  return (
    <div className="landing">
      <header className="land-bar">
        <Link className="land-brand" to="/">
          <BrandMark />
        </Link>
        <span className="land-free">100% 무료</span>
      </header>

      <main className="land-hero">
        <p className="land-badge">
          <Icon name="sparkles" />
          <span>초등 학부모 전용 스케줄러</span>
        </p>
        <h1>
          복잡한 학원·셔틀 일정,
          <br />
          <span className="land-gradient">한 장으로 끝.</span>
        </h1>
        <p className="land-copy">
          학교, 방과후, 학원, 셔틀 시간까지.
          <br className="land-break" /> 우리 아이의 하루를 한눈에 보이는 시간표로 깔끔하게 정리해 보세요.
        </p>
        <div className="land-cta-wrap">
          <StartLink className="land-cta">내 아이 시간표 만들기</StartLink>
        </div>
        <ul className="land-benefits">
          {BENEFITS.map((item) => (
            <li key={item.label}>
              <Icon name={item.icon} className={`land-benefit-icon is-${item.tone}`} />
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </main>

      <section className="land-reviews" aria-labelledby="uses-title">
        <div className="land-reviews-inner">
          <div className="land-reviews-head">
            <span className="land-eyebrow">How it helps</span>
            <h2 id="uses-title">이럴 때 쓰기 좋아요</h2>
            <p>학교 시간표와 방과후 일정을 분 단위로 한 장에 모읍니다.</p>
          </div>
          <ul className="land-review-grid">
            {USES.map((use) => (
              <li key={use.title} className="land-review">
                <div>
                  <h3 className="land-use-title">{use.title}</h3>
                  <p>{use.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="land-guide">
            <h2>초등 시간표 만드는 방법</h2>
            <ol>
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="land-reviews-cta">
            <StartLink className="land-cta is-compact">지금 바로 시간표 만들기</StartLink>
          </div>
        </div>
      </section>

      <RelatedFooter inset />

      <PolicyLinks />
      <footer className="land-foot">© 2026 {SITE_NAME} · {SITE_OPERATOR}</footer>
    </div>
  )
}
