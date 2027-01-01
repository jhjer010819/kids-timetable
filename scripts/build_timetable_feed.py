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
PRODUCTS_PER_CATEGORY = 5

CATEGORIES = {
    "swim": ["어린이 수모", "어린이 수경", "어린이 수영가방", "어린이 수영복", "수영 타월"],
    "piano": ["어린이 악보철", "피아노 교본", "피아노 메트로놈", "피아노 의자", "피아노 건반 덮개"],
    "taekwondo": ["어린이 태권도복", "태권도 띠", "태권도 가방", "태권도 보호대", "어린이 마우스피스"],
    "art": ["어린이 미술가운", "크레파스", "초등 스케치북", "어린이 물감", "미술 가방"],
    "english": ["초등 영어 단어장", "초등 영어 문제집", "영어 원서", "초등 영어 사전", "영어 노트"],
    "math": ["초등 수학 문제집", "연산 문제집", "수학 노트", "초등 수학 익힘", "수학 자"],
    "jumprope": ["어린이 줄넘기", "스피드 줄넘기", "줄넘기 가방", "어린이 줄넘기 매트", "줄넘기 운동화"],
    "ballet": ["유아 발레복", "발레 슈즈", "발레 가방", "발레 타이즈", "발레 워머"],
    "soccer": ["어린이 축구화", "어린이 축구공", "축구 가방", "어린이 축구 양말", "축구 정강이 보호대"],
    "coding": ["초등 코딩 교재", "엔트리 교재", "어린이 타자 연습", "어린이 마우스", "코딩 노트"],
    "violin": ["어린이 바이올린 케이스", "바이올린 송진", "바이올린 악보", "바이올린 어깨받침", "바이올린 현"],
    "baduk": ["어린이 바둑판", "바둑 교재", "바둑알", "바둑 가방", "바둑 시계"],
    "tabletennis": ["어린이 탁구라켓", "탁구공", "탁구 가방", "탁구 러버", "탁구 케이스"],
    "badminton": ["어린이 배드민턴 라켓", "배드민턴 셔틀콕", "배드민턴 가방", "배드민턴 그립", "어린이 배드민턴화"],
    "reading": ["초등 독서록", "초등 필독서", "독서대", "어린이 북마크", "독서 노트"],
    "essay": ["초등 논술 교재", "초등 글쓰기", "원고지", "초등 일기장", "글쓰기 노트"],
    "science": ["초등 과학 실험 키트", "초등 과학 전집", "과학 노트", "어린이 현미경", "과학 실험 가운"],
}
DEFAULTS = ["초등 학원가방", "어린이 물통", "초등 필통"]


def read_product(item: dict) -> dict | None:
    name = str(item.get("productName") or "").strip()
    image = str(item.get("productImage") or "").strip()
    url = str(item.get("productUrl") or "").strip()
    if name and image.startswith("https://") and url.startswith("https://"):
        return {"url": url, "name": name, "image": image}
    return None


def search_keywords(
    client: CoupangClient, keywords: list[str], cap: int = PRODUCTS_PER_CATEGORY
) -> tuple[list[dict], dict | None]:
    products: list[dict] = []
    seen: set[str] = set()
    fallback = None
    for keyword in keywords:
        found = client.search(keyword, limit=10, sub_id=SUB_ID)
        for item in found:
            picked = read_product(item)
            if not picked or picked["url"] in seen:
                continue
            seen.add(picked["url"])
            products.append(picked)
            if len(products) >= cap:
                break
        if fallback is None:
            url = search_url(keyword)
            made = client.deeplinks([url], sub_id=SUB_ID)
            if url in made:
                fallback = {"url": made[url], "label": f"쿠팡에서 {keyword} 보기"}
        if len(products) >= cap:
            break
    return products, fallback


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.dry_run:
        print(f"카테고리 {len(CATEGORIES)}개, 기본 준비물 {len(DEFAULTS)}개, 카테고리당 상품 {PRODUCTS_PER_CATEGORY}개")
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
