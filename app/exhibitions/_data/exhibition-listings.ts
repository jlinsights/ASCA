import type { Language } from '@/lib/i18n/types'
import { CONTEST_23 } from '@/app/contests/_components/contest-23-data'
import type { HistoryEvent } from '@/app/history/_data/history-events'
import { historyEnglishTitle, localizeHistoryEvent } from '@/app/history/_data/history-i18n'
import { englishSubtitle } from '@/lib/utils/english-subtitle'
import { exhibitionRecordHref, hasExhibitionRecord } from '@/lib/exhibitions/record-ids'
import { exhibitionEvents } from './planned-exhibitions'

export type ExhibitionStatus = 'current' | 'upcoming' | 'past'
export type ExhibitionSource = 'association' | 'external'

export interface ExhibitionListing {
  id: string
  title: string
  /** 제목 아래 작은 영문 표기 — 영어 화면이거나 영어 표기가 없으면 비운다 */
  titleEn?: string
  subtitle?: string
  venue?: string
  date: string
  year: number
  source: ExhibitionSource
  organizer?: string
  /** 참여하는 협회 정회원 작가 — 호·이름·직위 */
  participants?: string
  status: ExhibitionStatus
  paidPromotion: boolean
  online: boolean
  poster?: string
  href?: string
  sortDate: string
}

export interface ExhibitionPromotion {
  id: string
  publication: 'draft' | 'approved'
  publishFrom: string
  publishUntil: string
  startDate: string
  endDate: string
  paidPromotion: boolean
  online?: boolean
  poster?: string
  href?: string
  /**
   * 협회 정회원(이사)의 전시 — 무료로 싣고, 게재 기간 동안 공지사항·행사 목록에도 같은 포스터로 연결한다.
   */
  memberExhibition?: boolean
  copy: Record<
    Language,
    { title: string; subtitle?: string; venue: string; organizer: string; participants?: string }
  >
}

// 사무국이 자료·공개 권한·계약을 확인한 실제 전시만 추가한다. 예시 전시는 공개하지 않는다.
// 결제만으로 자동 게시하지 않는다.
export const exhibitionPromotions: readonly ExhibitionPromotion[] = [
  {
    // Poster supplied by the chairman on 2026-12-06. Free listing; ends with the exhibition.
    id: 'dongbang-17th-graduation-2026',
    publication: 'approved',
    publishFrom: '2026-12-06',
    publishUntil: '2026-12-16',
    startDate: '2026-12-10',
    endDate: '2026-12-16',
    paidPromotion: false,
    memberExhibition: true,
    poster: '/images/exhibitions/promotions/dongbang-17th-graduation-2026.webp',
    copy: {
      ko: {
        title: '제17기 졸업작품전',
        subtitle: '동방문화대학원대학교 서예·문인화 교육강사과정',
        venue: '백악미술관 1·2층',
        organizer: '동방문화대학원대학교',
        // 참여 정회원 — 이사장 확인 2026-12-10
        participants: '진호 소정아 상임이사 · 홍원 손지영 회원작가',
      },
      en: {
        title: 'The 17th Graduation Exhibition',
        subtitle:
          'Calligraphy & Literati Painting Instructor Program, Dongbang Culture Graduate University',
        venue: 'Baekak Art Museum, 1F–2F',
        organizer: 'Dongbang Culture Graduate University',
        participants: 'Jinho So Jeong-a, Executive Director · Hongwon Son Ji-young, Member Artist',
      },
      ja: {
        title: '第17期 卒業作品展',
        subtitle: '東方文化大学院大学 書芸・文人画 教育講師課程',
        venue: '白岳美術館 1・2階',
        organizer: '東方文化大学院大学',
        participants: '珍湖 蘇貞娥 常任理事 · 紅苑 孫芝英 会員作家',
      },
      zh: {
        title: '第17期 畢業作品展',
        subtitle: '東方文化大學院大學 書藝・文人畫 教育講師課程',
        venue: '白岳美術館 1・2樓',
        organizer: '東方文化大學院大學',
        participants: '珍湖 蘇貞娥 常任理事 · 紅苑 孫芝英 會員作家',
      },
    },
  },
  {
    // Poster supplied by the chairman on 2026-12-06. Free listing; ends with the exhibition.
    id: 'hanhoek-distance-2026',
    publication: 'approved',
    publishFrom: '2026-12-06',
    publishUntil: '2026-12-31',
    startDate: '2026-12-25',
    endDate: '2026-12-31',
    paidPromotion: false,
    memberExhibition: true,
    poster: '/images/exhibitions/promotions/hanhoek-distance-2026.webp',
    copy: {
      ko: {
        title: '한획의 거리 展',
        subtitle: '작은미술관 보구곶 지역 협력전시 · 주관 현대서예작가그룹 브러시웨이즈',
        venue: '작은미술관 보구곶 (김포)',
        organizer: '희랑글씨',
        // 참여 정회원 — 이사장 확인 2026-12-10
        participants:
          '희랑 공경순 상임이사 · 아미 최제인 회원작가 · 서화 허현숙 회원작가 · 호윤 강명희 회원작가',
      },
      en: {
        title: 'The Distance of a Single Stroke',
        subtitle: 'Community partnership exhibition at Small Museum Bogugot · Hosted by Brushways',
        venue: 'Small Museum Bogugot, Gimpo',
        organizer: 'Heelang Geulssi',
        participants:
          'Heelang Kong Kyung-soon, Executive Director · Ami Choi Je-in, Member Artist · Seohwa Heo Hyun-sook, Member Artist · Hoyun Kang Myung-hee, Member Artist',
      },
      ja: {
        title: '「一画の距離」展',
        subtitle: '小さな美術館ボグゴッ 地域協力展 · 主管 現代書芸作家グループ Brushways',
        venue: '小さな美術館ボグゴッ（金浦）',
        organizer: 'ヒラングルッシ（Heelang Geulssi）',
        participants:
          '煕勆 孔慶順 常任理事 · 아미 최제인 会員作家 · 俆花 許玄淑 会員作家 · 湖誾 姜明姬 会員作家',
      },
      zh: {
        title: '「一畫的距離」展',
        subtitle: 'Bogugot 小美術館 地區合作展 · 承辦 現代書藝作家團體 Brushways',
        venue: 'Bogugot 小美術館（金浦）',
        organizer: 'Heelang Geulssi',
        participants:
          '煕勆 孔慶順 常任理事 · 아미 최제인 會員作家 · 俆花 許玄淑 會員作家 · 湖誾 姜明姬 會員作家',
      },
    },
  },
]

export const EXHIBITION_POSTERS: Record<string, string> = {
  'contest-23': '/images/business-plan/poster-2027.webp',
  '2026-4': '/images/business-plan/poster-2026.webp',
  '2025-6': '/images/business-plan/poster-2025.webp',
  '2024-9': '/images/business-plan/poster-2024.webp',
  '2023-5': '/images/business-plan/poster-2023.webp',
  '2022-7': '/images/business-plan/poster-2022.webp',
  '2021-7': '/images/business-plan/poster-2021.webp',
  '2020-10': '/images/business-plan/poster-2020.webp',
  '2019-7': '/images/business-plan/poster-2019.webp',
}

export function exhibitionToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const value = (type: string) => parts.find(part => part.type === type)!.value
  return `${value('year')}-${value('month')}-${value('day')}`
}

function validDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  )
}

function safeHref(value?: string): string | undefined {
  if (!value || /[\s\\]/.test(value)) return undefined
  if (value.startsWith('/') && !value.startsWith('//')) return value
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
  } catch {
    return undefined
  }
}

function status(start: string, end: string, today: string): ExhibitionStatus {
  return today < start ? 'upcoming' : today > end ? 'past' : 'current'
}

/** 승인됐고 날짜가 맞으며 오늘이 게재 기간 안인 홍보 — 전시·공지·행사 목록이 같은 문으로 들어온다 */
export function activePromotions(
  today: string,
  promotions: readonly ExhibitionPromotion[] = exhibitionPromotions
): ExhibitionPromotion[] {
  const seen = new Set<string>()
  return promotions.filter(promotion => {
    if (
      promotion.publication !== 'approved' ||
      !validDate(promotion.publishFrom) ||
      !validDate(promotion.publishUntil) ||
      promotion.publishUntil < promotion.publishFrom ||
      today < promotion.publishFrom ||
      today > promotion.publishUntil ||
      !validDate(promotion.startDate) ||
      !validDate(promotion.endDate) ||
      promotion.endDate < promotion.startDate ||
      seen.has(promotion.id)
    )
      return false
    seen.add(promotion.id)
    return true
  })
}

export function promotionStatus(promotion: ExhibitionPromotion, today: string): ExhibitionStatus {
  return status(promotion.startDate, promotion.endDate, today)
}

/** 내부 경로만 — 외부 주소·프로토콜 상대 주소는 버린다 */
export function promotionPoster(promotion: ExhibitionPromotion): string | undefined {
  const href = safeHref(promotion.poster)
  return href?.startsWith('/') ? href : undefined
}

/** 전시 목록(전체)에서 이 홍보 카드로 바로 가는 주소 — 상태가 바뀌어도 같은 페이지에 남는다 */
export function promotionListingHref(promotion: Pick<ExhibitionPromotion, 'id'>): string {
  return `/exhibitions#promotion-${promotion.id}`
}

export function getExhibitionListings(
  language: Language,
  today: string,
  events: readonly HistoryEvent[] = exhibitionEvents(),
  promotions: readonly ExhibitionPromotion[] = exhibitionPromotions
): ExhibitionListing[] {
  const records: ExhibitionListing[] = events
    .filter(event => event.type === 'exhibition')
    .map(source => {
      const event = localizeHistoryEvent(source, language)
      const month = `${source.year}-${String(source.month).padStart(2, '0')}`
      const exact = source.id === `contest-${CONTEST_23.edition}`
      const state = exact
        ? status(CONTEST_23.exhibitionStart, CONTEST_23.exhibitionEnd, today)
        : status(month, month, today.slice(0, 7))
      return {
        id: source.id,
        title: event.title,
        titleEn: englishSubtitle(historyEnglishTitle(source), event),
        subtitle: event.subtitle,
        venue: event.venue,
        date: event.date ?? String(event.year),
        year: event.year,
        source: 'association',
        status: state,
        paidPromotion: false,
        online: event.online === true,
        poster: EXHIBITION_POSTERS[source.id],
        // 따로 안내 페이지가 없는 협회 전시는 회차 기록 페이지로 잇는다
        href:
          safeHref(event.href) ??
          (hasExhibitionRecord(source.id) ? exhibitionRecordHref(source.id) : undefined),
        sortDate: exact ? CONTEST_23.exhibitionStart : `${month}-01`,
      }
    })
  for (const promotion of activePromotions(today, promotions)) {
    const copy = promotion.copy[language]
    if (!copy?.title.trim() || !copy.organizer.trim() || !copy.venue.trim()) continue
    records.push({
      ...copy,
      titleEn: englishSubtitle(promotion.copy.en?.title, copy),
      id: `promotion-${promotion.id}`,
      source: 'external',
      status: promotionStatus(promotion, today),
      date: `${promotion.startDate} — ${promotion.endDate}`,
      year: Number(promotion.startDate.slice(0, 4)),
      paidPromotion: promotion.paidPromotion,
      online: promotion.online === true,
      poster: promotionPoster(promotion),
      href: safeHref(promotion.href),
      sortDate: promotion.startDate,
    })
  }
  return records.toSorted(
    (a, b) => b.sortDate.localeCompare(a.sortDate) || a.id.localeCompare(b.id)
  )
}
