import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { QUIZ_SECTION_LABEL, QUIZ_SECTION_URL, isQuizSectionUrl, withQuizSection } from "../src/quizLink.ts"

const quiz = { title: QUIZ_SECTION_LABEL, url: QUIZ_SECTION_URL }

describe("quiz section link", () => {
  it("uses the short Korean label 퀴즈", () => {
    assert.equal(QUIZ_SECTION_LABEL, "퀴즈")
    assert.equal(QUIZ_SECTION_LABEL.includes("어바웃"), false)
    assert.equal(QUIZ_SECTION_URL, "https://mymallow.cloud/quiz/")
  })

  it("recognizes only the quiz section, not a single quiz", () => {
    assert.equal(isQuizSectionUrl("https://mymallow.cloud/quiz/"), true)
    assert.equal(isQuizSectionUrl("https://mymallow.cloud/quiz"), true)
    assert.equal(isQuizSectionUrl("https://mymallow.cloud/quiz/chosung/"), false)
    assert.equal(isQuizSectionUrl("http://mymallow.cloud/quiz/"), false)
    assert.equal(isQuizSectionUrl("not a url"), false)
  })

  it("keeps fetched tools and still appends the quiz link", () => {
    const tools = [
      { title: "초등 입학·학년 계산기", url: "https://mymallow.cloud/tools/chodeung-iphak/" },
      { title: "교외체험학습 문장 메이커", url: "https://fieldtrip.mymallow.cloud/" },
    ]
    const posts = [{ title: "늘봄학교", url: "https://mymallow.cloud/blog/neulbom/" }]
    const next = withQuizSection(tools, quiz, posts)
    assert.deepEqual(
      next.map((item) => item.title),
      ["초등 입학·학년 계산기", "교외체험학습 문장 메이커", "퀴즈"],
    )
    assert.equal(next[2]?.url, QUIZ_SECTION_URL)
  })

  it("still shows the quiz link when the related list is empty", () => {
    const next = withQuizSection([], quiz, [])
    assert.deepEqual(next, [quiz])
  })

  it("does not duplicate a quiz section that the payload already includes", () => {
    const tools = [
      { title: "퀴즈", url: "https://mymallow.cloud/quiz" },
      { title: "초등 입학·학년 계산기", url: "https://mymallow.cloud/tools/chodeung-iphak/" },
    ]
    const next = withQuizSection(tools, { title: "퀴즈", url: QUIZ_SECTION_URL })
    assert.equal(next.length, 2)
    assert.equal(next.filter((item) => isQuizSectionUrl(item.url)).length, 1)
  })
})
