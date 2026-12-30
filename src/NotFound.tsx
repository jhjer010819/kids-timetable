import { Link } from "react-router-dom"
import { BrandMark } from "./components/BrandMark"
import { PolicyLinks } from "./components/PolicyLinks"
import { SITE_NAME } from "./brand"

export default function NotFound() {
  return (
    <div className="landing">
      <header className="land-bar">
        <Link className="land-brand" to="/">
          <BrandMark />
        </Link>
      </header>
      <main className="land-hero">
        <h1>페이지를 찾을 수 없습니다</h1>
        <p className="land-copy">주소가 바뀌었거나 없는 페이지입니다. {SITE_NAME} 첫 화면으로 돌아가 주세요.</p>
        <div className="land-cta-wrap">
          <Link className="land-cta" to="/">
            첫 화면으로
          </Link>
        </div>
      </main>
      <PolicyLinks />
    </div>
  )
}
