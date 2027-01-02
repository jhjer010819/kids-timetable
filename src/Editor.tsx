import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { BrandMark } from "./components/BrandMark"
import { RelatedFooter } from "./components/RelatedFooter"
import { PolicyLinks } from "./components/PolicyLinks"
import { AfterEditor } from "./components/AfterEditor"
import { SchoolEditor } from "./components/SchoolEditor"
import { defaultPlan, planHasSample, withoutSampleItems, type AfterPlan, type SchoolPlan } from "./plan"
import { loadPlan, savePlan } from "./planStorage"

type EditorTab = "school" | "after"

export default function Editor() {
  const [params, setParams] = useSearchParams()
  const tab: EditorTab = params.get("tab") === "after" ? "after" : "school"
  const focusId = params.get("open")
  const [plan, setPlan] = useState(loadPlan)

  function selectTab(next: EditorTab) {
    setParams({ tab: next }, { replace: true })
  }

  useEffect(() => {
    savePlan(plan)
  }, [plan])

  function updateSchool(school: SchoolPlan) {
    setPlan((current) => ({ ...current, school }))
  }

  function updateAfter(after: AfterPlan) {
    setPlan((current) => ({ ...current, after }))
  }

  function resetPlan() {
    const ok = window.confirm("예시 일정으로 되돌릴까요? 지금까지 입력한 학교·방과후 일정은 지워집니다.")
    if (!ok) return
    setPlan(defaultPlan())
  }

  return (
    <div className="editor-page">
      <div className="editor-frame">
        <header className="editor-bar">
          <Link className="land-brand" to="/">
            <BrandMark />
          </Link>
          <span className="editor-free">100% 무료</span>
        </header>

        <section className="step-make">
          <div className="step-lead">
            <h1>시간표 만들기</h1>
            <p>학교와 방과후 분단위 스케줄, 한 장으로 끝!</p>
          </div>

          <div className="step-work">
        {planHasSample(plan) ? (
          <div className="sample-banner" role="status">
            <p>
              <span className="sample-tag">예시</span> 지금 보이는 학교·방과후 일정은 예시입니다. 눌러서 고치거나 빈 시간표로 시작할 수 있어요.
            </p>
            <button type="button" className="sample-clear" onClick={() => setPlan(withoutSampleItems(plan))}>
              빈 시간표로 시작
            </button>
          </div>
        ) : null}

        <div className="mode-tabs" role="tablist" aria-label="일정 종류">
          <button
            type="button"
            role="tab"
            id="tab-school"
            aria-selected={tab === "school"}
            aria-controls="panel-school"
            className={tab === "school" ? "mode-tab is-on" : "mode-tab"}
            onClick={() => selectTab("school")}
          >
            <span aria-hidden="true">🏫</span>
            학교
          </button>
          <button
            type="button"
            role="tab"
            id="tab-after"
            aria-selected={tab === "after"}
            aria-controls="panel-after"
            className={tab === "after" ? "mode-tab is-on" : "mode-tab"}
            onClick={() => selectTab("after")}
          >
            <span aria-hidden="true">🎒</span>
            방과후
          </button>
        </div>

        <div
          role="tabpanel"
          id={tab === "school" ? "panel-school" : "panel-after"}
          aria-labelledby={tab === "school" ? "tab-school" : "tab-after"}
        >
          {tab === "school" ? (
            <SchoolEditor school={plan.school} onChange={updateSchool} focusId={focusId} />
          ) : (
            <AfterEditor after={plan.after} onChange={updateAfter} focusId={focusId} />
          )}
        </div>

        <div className="editor-dock">
          <button type="button" className="reset-plan" onClick={resetPlan}>
            예시 일정으로 되돌리기
          </button>
        </div>
          </div>
        </section>

        <RelatedFooter />
        <PolicyLinks />
      </div>

      <div className="editor-preview-dock">
        <Link className="editor-preview" to={`/preview?tab=${tab}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>시간표 미리보기</span>
        </Link>
      </div>
    </div>
  )
}
