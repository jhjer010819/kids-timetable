// related.json을 불러오지 못할 때 보여 주는 기본 목록. 평소에는 https://mymallow.cloud/tools/related.json 의 최신 내용으로 바뀐다.
import type { RelatedEntry } from "./components/RelatedFooter"

export const RELATED_FALLBACK: RelatedEntry = {
  "relatedTools": [
    {
      "title": "초등 입학·학년 계산기",
      "url": "https://mymallow.cloud/tools/chodeung-iphak/",
      "thumb": "https://mymallow.cloud/images/tools/chodeung-iphak-thumb.png",
      "desc": "생년월일로 입학 연도와 지금 학년을 바로 확인합니다."
    },
    {
      "title": "교외체험학습 문장 메이커",
      "url": "https://fieldtrip.mymallow.cloud/",
      "thumb": "https://mymallow.cloud/images/tools/fieldtrip-thumb.png",
      "desc": "체험학습 신청서와 결과보고서 문장을 만들어 줍니다."
    }
  ],
  "relatedPosts": [
    {
      "title": "초등 늘봄학교 신청 방법과 대상, 운영 시간·비용과 방학 중 이용",
      "url": "https://mymallow.cloud/blog/chodeung-neulbom-hakgyo-sincheong-bangbeop-daesang-unyeong-sigan-biyong-banghak-jung-iyong/",
      "thumb": "https://mymallow.cloud/images/neulbom-hakgyo.jpg",
      "desc": "초등 늘봄학교(초등돌봄·교육)의 이용 대상, 1·2학년 매일 2시간 무상 프로그램과 3학년 방과후 이용권, 운영 시간·비용, 방학 중 운영과 신청 방법을 교육부 공식 안내로 정리했습니다.",
      "meta": "교육 · 2026.11.20"
    },
    {
      "title": "아이 스마트폰이 걱정될 때, 부모가 먼저 해볼 수 있는 자가진단",
      "url": "https://mymallow.cloud/blog/ai-seumateupon-gwaijon-bumo-jagajindan/",
      "thumb": "https://mymallow.cloud/images/smartphone-overdependence.jpg",
      "desc": "초등 저학년 아이를 둔 부모가 스마트쉼센터 유아동 관찰자 척도로 과의존을 가늠하는 방법과, 결과 단계의 의미, 무료 상담 연락처를 적어 두었습니다.",
      "meta": "생활정보 · 2026.12.04"
    },
    {
      "title": "아이 있는 집에서 닌텐도 스위치 온라인 패밀리 플랜을 고르기 전에",
      "url": "https://mymallow.cloud/blog/nintendo-switch-online-paemilli-peullaen/",
      "thumb": "https://mymallow.cloud/images/nso-family-plan.jpg",
      "desc": "닌텐도 스위치 온라인 패밀리 플랜의 요금과 최대 인원, 그리고 한국에서는 아이 어카운트로 서비스를 쓸 수 없다는 공식 기준을 아이 있는 집의 시선으로 풀어 썼습니다.",
      "meta": "IT · 2026.12.04"
    },
    {
      "title": "초등학생 아들과 닌텐도 스위치, 보호자 설정부터 켜 두기",
      "url": "https://mymallow.cloud/blog/switch-bohoja-seoljeong/",
      "thumb": "https://mymallow.cloud/images/switch-parental-controls.jpg",
      "desc": "초등 저학년 아이와 닌텐도 스위치, 스위치 2를 함께 쓸 때 무료 앱 Nintendo Switch Parental Controls로 하루 플레이 시간과 연령, 대화 범위를 정해 두는 방법을 공식 안내를 바탕으로 정리했습니다.",
      "meta": "IT · 2026.12.04"
    }
  ]
}
