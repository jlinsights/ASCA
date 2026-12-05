import type { Language } from '@/lib/i18n/types'
import { CONTEST_23 } from '@/app/contests/_components/contest-23-data'
import type { HistoryEvent } from '@/app/history/_data/history-events'
import { localizeHistoryEvent } from '@/app/history/_data/history-i18n'
import { exhibitionEvents } from './planned-exhibitions'

export type ExhibitionStatus = 'current' | 'upcoming' | 'past'
export type ExhibitionSource = 'association' | 'external'

export interface ExhibitionListing {
  id: string
  title: string
  subtitle?: string
  venue?: string
  date: string
  year: number
  source: ExhibitionSource
  organizer?: string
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
  /** 포스터 픽셀 크기 — 공지 상세에 포스터를 그릴 때 자리를 미리 잡는다 */
  posterSize?: { width: number; height: number }
  href?: string
  copy: Record<Language, { title: string; subtitle?: string; venue: string; organizer: string }>
}

// 사무국이 자료·공개 권한·계약을 확인한 실제 전시만 추가한다. 예시 전시는 공개하지 않는다.
// 결제만으로 자동 게시하지 않는다.
export const exhibitionPromotions: readonly ExhibitionPromotion[] = [
  {
    // 협회 진호 소정아 이사·홍원 손지영 회원작가 참여. 이사장이 포스터와 함께 게시를 요청했다(2026-12-04)
    id: 'dongbang-graduation-2026',
    publication: 'approved',
    publishFrom: '2026-12-04',
    publishUntil: '2027-12-31',
    startDate: '2026-12-10',
    endDate: '2026-12-16',
    paidPromotion: false,
    poster: '/images/exhibitions/dongbang-graduation-2026.webp',
    posterSize: { width: 900, height: 1236 },
    href: '/notice/e83c5787-92ce-4de3-bb0b-9825e5c2f587',
    copy: {
      ko: {
        title: '卒業作品展 — 제17기 서예·문인화 교육강사과정',
        subtitle: '진호 소정아 이사 · 홍원 손지영 회원작가 참여',
        venue: '백악미술관 1·2층',
        organizer: '동방문화대학원대학교',
      },
      en: {
        title: 'Graduation Exhibition — 17th Calligraphy & Literati Painting Instructor Course',
        subtitle: 'With ASCA director Jinho So Jeong-a and member artist Hongwon Son Ji-young',
        venue: 'Baekak Art Museum, 1F–2F',
        organizer: 'Dongbang Culture Graduate University',
      },
      ja: {
        title: '卒業作品展 — 第17期 書芸・文人画 教育講師課程',
        subtitle: '協会理事 蘇貞娥（ジンホ）・会員作家 孫芝英（ホンウォン）出品',
        venue: '白岳美術館 1・2階',
        organizer: '東方文化大学院大学',
      },
      zh: {
        title: '卒業作品展 — 第17期 書藝·文人畫 教育講師課程',
        subtitle: '協會理事 蘇貞娥（Jinho）· 會員作家 孫芝英（Hongwon）參展',
        venue: '白岳美術館 1、2樓',
        organizer: '東方文化大學院大學',
      },
    },
  },
  {
    // 이사장이 포스터를 받아 게시를 요청했다(2026-12-04). 같은 내용의 공지가 notices 표에 있다
    id: 'heelang-members-2026',
    publication: 'approved',
    publishFrom: '2026-12-04',
    publishUntil: '2027-12-31',
    startDate: '2026-12-25',
    endDate: '2026-12-31',
    paidPromotion: false,
    poster: '/images/exhibitions/heelang-members-2026.webp',
    posterSize: { width: 675, height: 960 },
    href: '/notice/4c71550b-0b85-4c4b-8478-4514672e510d',
    copy: {
      ko: {
        title: '희랑글씨 회원전',
        subtitle: '작은미술관 보구곶 지역 협력전시',
        venue: '작은미술관 보구곶',
        organizer: '희랑글씨',
      },
      en: {
        title: "Heelang Geulssi Members' Exhibition",
        subtitle: 'Regional partnership exhibition at Small Art Museum Bogugot',
        venue: 'Small Art Museum Bogugot',
        organizer: 'Heelang Geulssi',
      },
      ja: {
        title: 'ヒラン書会 会員展',
        subtitle: '小さな美術館ボググッ 地域協力展',
        venue: '小さな美術館ボググッ（Bogugot）',
        organizer: 'ヒラン書会（Heelang Geulssi）',
      },
      zh: {
        title: '熙勆書會 會員展',
        subtitle: '小美術館 Bogugot 地區合作展',
        venue: '小美術館 Bogugot',
        organizer: '熙勆書會（Heelang Geulssi）',
      },
    },
  },
]

export interface NoticePoster {
  src: string
  width: number
  height: number
  /** 한국어 전시명 — 대체 글에 쓴다 */
  title: string
}

/** 공지 상세에 붙일 전시 포스터 — 홍보 항목의 링크가 그 공지(/notice/<id>)를 가리킬 때만 */
export function noticePoster(
  noticeId: string,
  promotions: readonly ExhibitionPromotion[] = exhibitionPromotions
): NoticePoster | undefined {
  const promotion = promotions.find(
    item => item.publication === 'approved' && item.href === `/notice/${noticeId}`
  )
  const src = safeHref(promotion?.poster)
  if (!promotion?.posterSize || !src?.startsWith('/')) return undefined
  return { src, ...promotion.posterSize, title: promotion.copy.ko.title }
}

const POSTERS: Record<string, string> = {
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
        subtitle: event.subtitle,
        venue: event.venue,
        date: event.date ?? String(event.year),
        year: event.year,
        source: 'association',
        status: state,
        paidPromotion: false,
        online: event.online === true,
        poster: POSTERS[source.id],
        href: safeHref(event.href),
        sortDate: exact ? CONTEST_23.exhibitionStart : `${month}-01`,
      }
    })
  const seen = new Set<string>()
  for (const promotion of promotions) {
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
      continue
    const copy = promotion.copy[language]
    if (!copy?.title.trim() || !copy.organizer.trim() || !copy.venue.trim()) continue
    seen.add(promotion.id)
    records.push({
      ...copy,
      id: `promotion-${promotion.id}`,
      source: 'external',
      status: status(promotion.startDate, promotion.endDate, today),
      date: `${promotion.startDate} — ${promotion.endDate}`,
      year: Number(promotion.startDate.slice(0, 4)),
      paidPromotion: promotion.paidPromotion,
      online: promotion.online === true,
      poster: safeHref(promotion.poster)?.startsWith('/') ? safeHref(promotion.poster) : undefined,
      href: safeHref(promotion.href),
      sortDate: promotion.startDate,
    })
  }
  return records.toSorted(
    (a, b) => b.sortDate.localeCompare(a.sortDate) || a.id.localeCompare(b.id)
  )
}
