import assert from "node:assert/strict"
import { test } from "node:test"
import { QR_LINK, SHARE_LINK, SHARE_TEXT, SITE_BRAND, SITE_NAME } from "../src/brand.ts"

test("brand and share copy stay aligned", () => {
  assert.equal(SITE_NAME, "초등 시간표")
  assert.equal(SITE_BRAND, "초등 시간표 | 마이멜로")
  assert.equal(SHARE_LINK, "https://timetable.mymallow.cloud/?utm_source=share&utm_medium=image&utm_campaign=timetable_share")
  assert.equal(QR_LINK, "https://timetable.mymallow.cloud/?utm_source=qr&utm_medium=image&utm_campaign=timetable_share")
  assert.equal(SHARE_TEXT, "초등 시간표 | 마이멜로에서 만든 시간표예요.\nhttps://timetable.mymallow.cloud/?utm_source=share&utm_medium=image&utm_campaign=timetable_share")
})
