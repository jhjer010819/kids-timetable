import assert from "node:assert/strict"
import { test } from "node:test"
import {
  durationCrossesMidnight,
  invalidPlanItems,
  isValidRange,
  planHasSample,
  rangeProblem,
  withoutSampleItems,
  type EditorPlan,
} from "../src/plan.ts"

test("same-day ranges must end after they start", () => {
  assert.equal(isValidRange("08:50", "09:30"), true)
  assert.equal(isValidRange("08:50", "08:50"), false)
  assert.equal(isValidRange("22:00", "01:00"), false)
  assert.match(rangeProblem("22:00", "01:00") ?? "", /자정/)
})

test("duration chips that pass 23:59 are blocked", () => {
  assert.equal(durationCrossesMidnight("23:00", 50), false)
  assert.equal(durationCrossesMidnight("23:00", 60), true)
  assert.equal(durationCrossesMidnight("22:00", 120), true)
})

test("preview can count saved rows the board cannot draw", () => {
  const plan: EditorPlan = {
    school: {
      skipped: false,
      arrivalTime: "08:40",
      slots: [{ id: "s1", kind: "period", label: "1교시", startTime: "09:30", endTime: "08:50", subject: "", subjects: {}, days: ["Mon"] }],
    },
    after: {
      skipped: false,
      items: [
        { id: "a1", category: "학원", name: "야간", startTime: "22:00", endTime: "01:00", days: ["Fri"] },
        { id: "a2", category: "픽업", name: "셔틀", startTime: "14:00", endTime: "14:00", days: ["Fri"] },
      ],
    },
  }
  assert.deepEqual(
    invalidPlanItems(plan).map((item) => item.id),
    ["s1", "a1"],
  )
})

test("blank start removes only sample rows", () => {
  const plan: EditorPlan = {
    school: {
      skipped: false,
      arrivalTime: "08:40",
      slots: [
        { id: "s1", kind: "period", label: "1교시", startTime: "08:50", endTime: "09:30", subject: "", subjects: {}, days: ["Mon"], sample: true },
        { id: "s2", kind: "period", label: "5교시", startTime: "13:00", endTime: "13:40", subject: "", subjects: {}, days: ["Mon"] },
      ],
    },
    after: {
      skipped: false,
      items: [
        { id: "a1", category: "학원", name: "태권도", startTime: "14:00", endTime: "15:00", days: ["Mon"], sample: true },
        { id: "a2", category: "학원", name: "수영", startTime: "16:00", endTime: "17:00", days: ["Tue"] },
      ],
    },
  }
  assert.equal(planHasSample(plan), true)
  const next = withoutSampleItems(plan)
  assert.deepEqual(
    next.school.slots.map((slot) => slot.id),
    ["s2"],
  )
  assert.deepEqual(
    next.after.items.map((item) => item.id),
    ["a2"],
  )
})
