import assert from "node:assert/strict"
import { test } from "node:test"
import { layoutRanges } from "../src/time.ts"

const r = (id: string, startTime: string, endTime: string) => ({ id, startTime, endTime })

test("identical blocks split the column in half", () => {
  const lanes = layoutRanges([r("a", "15:00", "16:00"), r("b", "15:00", "16:00")])
  assert.deepEqual(lanes.get("a"), { lane: 0, lanes: 2 })
  assert.deepEqual(lanes.get("b"), { lane: 1, lanes: 2 })
})

test("staggered overlap splits only the blocks that share time", () => {
  const lanes = layoutRanges([
    r("tkd", "14:00", "15:00"),
    r("art", "14:30", "15:30"),
    r("piano", "15:30", "16:00"),
  ])
  assert.deepEqual(lanes.get("tkd"), { lane: 0, lanes: 2 })
  assert.deepEqual(lanes.get("art"), { lane: 1, lanes: 2 })
  assert.deepEqual(lanes.get("piano"), { lane: 0, lanes: 1 })
})

test("touching blocks keep the full width", () => {
  const lanes = layoutRanges([r("a", "09:00", "09:40"), r("b", "09:40", "10:20")])
  assert.deepEqual(lanes.get("a"), { lane: 0, lanes: 1 })
  assert.deepEqual(lanes.get("b"), { lane: 0, lanes: 1 })
})

test("a long block beside two short ones reuses the free lane", () => {
  const lanes = layoutRanges([r("long", "14:00", "17:00"), r("x", "14:00", "15:00"), r("y", "15:30", "16:30")])
  assert.deepEqual(lanes.get("long"), { lane: 0, lanes: 2 })
  assert.deepEqual(lanes.get("x"), { lane: 1, lanes: 2 })
  assert.deepEqual(lanes.get("y"), { lane: 1, lanes: 2 })
})
