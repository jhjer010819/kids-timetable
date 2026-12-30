"""초등 시간표용 쿠팡 파트너스 피드를 만든다.

사용자 입력은 쓰지 않는다. 내부 카테고리 검색어만 쿠팡에 보낸다.
결과: public/affiliate/timetable.json

  python scripts/build_timetable_feed.py
  python scripts/build_timetable_feed.py --dry-run
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from coupang_client import CoupangClient, CoupangError, search_url  # noqa: E402

DISCLOSURE = "이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
SUB_ID = "Timetablemallow"
OUT = ROOT / "public" / "affiliate" / "timetable.json"

CATEGORIES = {
    "swim": ["어린이 수모", "어린이 수경", "어린이 수영가방"],
    "piano": ["어린이 악보철", "피아노 교본", "피아노 메트로놈"],
    "taekwondo": ["어린이 태권도복", "태권도 띠", "태권도 가방"],
    "art": ["어린이 미술가운", "크레파스", "초등 스케치북"],
    "english": ["초등 영어 단어장", "초등 영어 문제집", "영어 원서"],
    "math": ["초등 수학 문제집", "연산 문제집", "수학 노트"],
    "jumprope": ["어린이 줄넘기", "스피드 줄넘기", "줄넘기 가방"],
    "ballet": ["유아 발레복", "발레 슈즈", "발레 가방"],
    "soccer": ["어린이 축구화", "어린이 축구공", "축구 가방"],
    "coding": ["초등 코딩 교재", "엔트리 교재", "어린이 타자 연습"],
    "violin": ["어린이 바이올린 케이스", "바이올린 송진", "바이올린 악보"],
    "baduk": ["어린이 바둑판", "바둑 교재", "바둑알"],
    "tabletennis": ["어린이 탁구라켓", "탁구공", "탁구 가방"],
    "badminton": ["어린이 배드민턴 라켓", "배드민턴 셔틀콕", "배드민턴 가방"],
    "reading": ["초등 독서록", "초등 필독서", "독서대"],
    "essay": ["초등 논술 교재", "초등 글쓰기", "원고지"],
    "science": ["초등 과학 실험 키트", "초등 과학 전집", "과학 노트"],
}
DEFAULTS = ["초등 학원가방", "어린이 물통", "초등 필통"]


def pick_product(products: list[dict]) -> dict | None:
    for item in products:
        name = str(item.get("productName") or "").strip()
        image = str(item.get("productImage") or "").strip()
        url = str(item.get("productUrl") or "").strip()
        if name and image.startswith("https://") and url.startswith("https://"):
            return {"url": url, "name": name, "image": image}
    return None


def search_keywords(client: CoupangClient, keywords: list[str]) -> tuple[list[dict], dict | None]:
    products: list[dict] = []
    seen: set[str] = set()
    fallback = None
    for keyword in keywords:
        found = client.search(keyword, limit=5, sub_id=SUB_ID)
        picked = pick_product(found)
        if picked and picked["url"] not in seen:
            seen.add(picked["url"])
            products.append(picked)
        if fallback is None:
            url = search_url(keyword)
            made = client.deeplinks([url], sub_id=SUB_ID)
            if url in made:
                fallback = {"url": made[url], "label": f"쿠팡에서 {keyword} 보기"}
        if len(products) >= 3:
            break
    return products, fallback


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.dry_run:
        print(f"카테고리 {len(CATEGORIES)}개, 기본 준비물 {len(DEFAULTS)}개")
        return 0

    client = CoupangClient.from_env()
    categories: dict = {}
    try:
        for cid, keywords in CATEGORIES.items():
            products, fallback = search_keywords(client, keywords)
            categories[cid] = {"products": products, "fallback": fallback}
            print(f"{cid}: 상품 {len(products)}개")
        default_products, default_fallback = search_keywords(client, DEFAULTS)
    except CoupangError as err:
        print(f"검색을 멈춥니다: {err}")
        if not categories:
            return 1
        default_products, default_fallback = [], None

    feed = {
        "enabled": True,
        "disclosure": DISCLOSURE,
        "updatedAt": date.today().isoformat(),
        "categories": categories,
        "defaults": {"products": default_products, "fallback": default_fallback},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(feed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}에 썼습니다.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
