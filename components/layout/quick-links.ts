/**
 * 협회 여섯 갈래(募·展·作·學·會·規) — 인스타그램 하이라이트 커버와 같은 표지.
 * 規(규정)는 2026-12-20 더했다 — 정관·규정은 회원·출품자가 자주 찾는 근거 문서다.
 * 홈 바로가기(components/home/home-quick-links.tsx)와 각 갈래 페이지 하단 둘러보기
 * (components/layout/section-quick-links.tsx)가 이 표 하나를 읽는다.
 * 한자는 갈래를 가리키는 표지라 언어와 무관하게 그대로 두고, 이름만 번역한다.
 */
export const QUICK_LINKS = [
  { mark: '募', labelKey: 'homeQuickContests', href: '/contests' },
  { mark: '展', labelKey: 'homeQuickExhibitions', href: '/exhibitions' },
  { mark: '作', labelKey: 'homeQuickArtists', href: '/artists' },
  { mark: '學', labelKey: 'homeQuickAcademy', href: '/academy' },
  { mark: '會', labelKey: 'homeQuickAbout', href: '/introductions' },
  { mark: '規', labelKey: 'homeQuickRegulations', href: '/regulations' },
] as const

export type QuickLinkHref = (typeof QUICK_LINKS)[number]['href']
