// 회차 기록 페이지에 싣는 자료 — 사이트에 실제로 있는 파일만 적는다.
// 포스터는 전시 목록 카드와 같은 파일(exhibition-listings.ts 의 EXHIBITION_POSTERS)을 쓰고, 여기에는 그 밖의 팸플릿만 둔다.
// 회차는 연혁 제목(第19回·第20回)으로 맞췄다. 없는 자료를 만들어 넣지 않는다.

export interface RecordImage {
  src: string
  width: number
  height: number
}

export const RECORD_POSTER_SIZES: Record<string, Pick<RecordImage, 'width' | 'height'>> = {
  '/images/business-plan/poster-2019.webp': { width: 566, height: 785 },
  '/images/business-plan/poster-2020.webp': { width: 800, height: 1107 },
  '/images/business-plan/poster-2021.webp': { width: 800, height: 1113 },
  '/images/business-plan/poster-2022.webp': { width: 800, height: 1113 },
  '/images/business-plan/poster-2023.webp': { width: 800, height: 1021 },
  '/images/business-plan/poster-2024.webp': { width: 800, height: 1126 },
  '/images/business-plan/poster-2025.webp': { width: 800, height: 1422 },
  '/images/business-plan/poster-2026.webp': { width: 800, height: 1096 },
}

export const RECORD_PAMPHLETS: Record<string, readonly RecordImage[]> = {
  // 第19回 大韓民國 東洋書藝大展
  '2022-7': [
    { src: '/images/exhibitions/pamphlet-19th.avif', width: 2252, height: 806 },
    { src: '/images/exhibitions/pamphlet-19th-2.avif', width: 2252, height: 804 },
  ],
  // 第20回 大韓民國 東洋書藝大展
  '2023-5': [{ src: '/images/exhibitions/pamphlet-20th-cover.avif', width: 2014, height: 962 }],
}

/** 온라인으로 볼 수 있는 도록이 확인된 회차 — 지금은 2026 서경(書境) 하나 */
export const RECORD_FLIPBOOK_CATALOGS: ReadonlySet<string> = new Set(['2026-4'])
