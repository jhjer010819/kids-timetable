import assert from "node:assert/strict"
import { test } from "node:test"
import { academyCategoryIds, matchAcademyCategory, normalizeAcademyName } from "../src/academyMatch.ts"
import type { AfterPlan } from "../src/plan.ts"

test("normalizes academy names without sending raw text", () => {
  assert.equal(normalizeAcademyName("OO수영장"), "oo수영장")
  assert.equal(normalizeAcademyName("피아노 학원"), "피아노")
  assert.equal(matchAcademyCategory("OO수영장"), "swim")
  assert.equal(matchAcademyCategory("피아노 학원"), "piano")
  assert.equal(matchAcademyCategory("태권도"), "taekwondo")
})

test("ignores pickup, transport, rest, skipped, and sample-only plans", () => {
  const skipped: AfterPlan = { skipped: true, items: [] }
  assert.deepEqual(academyCategoryIds(skipped), ["default-bag", "default-bottle", "default-pencil"])

  const samples: AfterPlan = {
    skipped: false,
    items: [
      { id: "1", category: "학원", name: "태권도", startTime: "14:00", endTime: "15:00", days: ["Mon"], sample: true },
      { id: "2", category: "픽업", name: "정문 픽업", startTime: "14:00", endTime: "14:00", days: ["Mon"], sample: true },
    ],
  }
  assert.deepEqual(academyCategoryIds(samples), ["default-bag", "default-bottle", "default-pencil"])

  const real: AfterPlan = {
    skipped: false,
    items: [
      { id: "1", category: "학원", name: "OO수영장", startTime: "14:00", endTime: "15:00", days: ["Mon"] },
      { id: "2", category: "이동", name: "집", startTime: "15:00", endTime: "15:20", days: ["Mon"] },
      { id: "3", category: "휴식", name: "간식", startTime: "15:20", endTime: "15:40", days: ["Mon"] },
    ],
  }
  assert.deepEqual(academyCategoryIds(real), ["swim"])
})
