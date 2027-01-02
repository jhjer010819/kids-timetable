import assert from "node:assert/strict"
import { test } from "node:test"
import { pickCoupangProducts, type CoupangFeed, type CoupangProduct } from "../src/coupang.ts"
import type { AfterPlan } from "../src/plan.ts"

function product(id: string): CoupangProduct {
  return {
    url: `https://link.coupang.com/${id}`,
    name: id,
    image: `https://ads-partners.coupang.com/${id}.png`,
  }
}

const feed: CoupangFeed = {
  enabled: true,
  disclosure: "고지",
  categories: {
    swim: { products: [product("swim-1"), product("swim-2"), product("swim-3")] },
  },
  defaults: { products: [product("bag"), product("bottle"), product("pencil")] },
}

const swimPlan: AfterPlan = {
  skipped: false,
  items: [{ id: "1", category: "학원", name: "OO수영장", startTime: "14:00", endTime: "15:00", days: ["Mon"] }],
}

const samplePlan: AfterPlan = {
  skipped: false,
  items: [{ id: "1", category: "학원", name: "태권도", startTime: "14:00", endTime: "15:00", days: ["Mon"], sample: true }],
}

test("phone and modal keep 2-3 matched products", () => {
  const pick = pickCoupangProducts(swimPlan, feed, 3)
  assert.deepEqual(
    pick?.products.map((item) => item.name),
    ["swim-1", "swim-2", "swim-3"],
  )
})

test("wide sidebar fills to 5 with default supplies and no duplicates", () => {
  const pick = pickCoupangProducts(swimPlan, feed, 5)
  assert.deepEqual(
    pick?.products.map((item) => item.name),
    ["swim-1", "swim-2", "swim-3", "bag", "bottle"],
  )
})

test("wide sidebar uses default supplies when nothing matches", () => {
  const pick = pickCoupangProducts(samplePlan, feed, 5)
  assert.deepEqual(
    pick?.products.map((item) => item.name),
    ["bag", "bottle", "pencil"],
  )
})

test("identical product names are shown once", () => {
  const dupFeed: CoupangFeed = {
    ...feed,
    defaults: {
      products: [
        { url: "https://link.coupang.com/bag-a", name: "같은 가방", image: "https://ads-partners.coupang.com/bag-a.png" },
        { url: "https://link.coupang.com/bag-b", name: "같은 가방", image: "https://ads-partners.coupang.com/bag-b.png" },
        product("bottle"),
      ],
    },
  }
  const pick = pickCoupangProducts(samplePlan, dupFeed, 3)
  assert.deepEqual(
    pick?.products.map((item) => item.name),
    ["같은 가방", "bottle"],
  )
})
