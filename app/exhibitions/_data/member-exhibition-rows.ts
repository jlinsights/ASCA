import type { EventRow } from '@/app/events/_components/event-rows'
import { noticePhase, type NoticeRow } from '@/lib/notices/notice-view'
import { koDate } from '@/lib/utils/ko-date'
import {
  activePromotions,
  exhibitionPromotions,
  promotionListingHref,
  promotionPoster,
  promotionStatus,
  type ExhibitionPromotion,
} from './exhibition-listings'

/**
 * 협회 정회원(이사) 전시를 공지사항·행사 목록에 싣는 줄 — 전시 홍보(exhibitionPromotions) 한 곳에서 만든다.
 * 전시 목록과 같은 게재 기간을 따라 함께 열리고 함께 내려가며, 누르면 전시 목록의 그 카드로 간다.
 * 공지·행사는 원문 한국어로 싣는다(DB 공지·행사와 같은 규칙).
 */

const MEMBER_NOTE = '협회 정회원 이사 전시'

function memberPromotions(
  today: string,
  promotions: readonly ExhibitionPromotion[]
): ExhibitionPromotion[] {
  return activePromotions(today, promotions).filter(promotion => {
    const ko = promotion.copy.ko
    return (
      promotion.memberExhibition === true &&
      Boolean(ko?.title.trim() && ko.venue.trim() && ko.organizer.trim())
    )
  })
}

function summaryOf(promotion: ExhibitionPromotion): string {
  const { subtitle } = promotion.copy.ko
  return [MEMBER_NOTE, subtitle?.trim()].filter(Boolean).join(' · ')
}

function periodText(promotion: ExhibitionPromotion): string {
  const { startDate: start, endDate: end } = promotion
  if (start === end) return koDate(start)
  return `${koDate(start)} – ${koDate(end, start.slice(0, 4) !== end.slice(0, 4))}`
}

export function memberExhibitionNoticeRows(
  today: string,
  promotions: readonly ExhibitionPromotion[] = exhibitionPromotions
): NoticeRow[] {
  return memberPromotions(today, promotions).map(promotion => {
    const { title, venue, organizer, subtitle } = promotion.copy.ko
    const period = { start: promotion.startDate, end: promotion.endDate }
    const [year, month, day] = promotion.publishFrom.split('-')
    return {
      id: `exhibition-${promotion.id}`,
      href: promotionListingHref(promotion),
      title,
      summary: summaryOf(promotion),
      category: 'event',
      pinned: false,
      published: promotion.publishFrom,
      year: Number(year),
      monthDay: `${month}.${day}`,
      period,
      phase: noticePhase(period, today),
      place: venue,
      poster: promotionPoster(promotion),
      searchText: [title, subtitle ?? '', venue, organizer, MEMBER_NOTE, '전시']
        .join('\n')
        .toLowerCase(),
    }
  })
}

export function memberExhibitionEventRows(
  today: string,
  promotions: readonly ExhibitionPromotion[] = exhibitionPromotions
): EventRow[] {
  return memberPromotions(today, promotions).map(promotion => {
    const { title, venue, organizer } = promotion.copy.ko
    const [year, month, day] = promotion.startDate.split('-').map(Number) as [
      number,
      number,
      number,
    ]
    const state = promotionStatus(promotion, today)
    return {
      id: `exhibition-${promotion.id}`,
      href: promotionListingHref(promotion),
      title,
      summary: summaryOf(promotion),
      type: 'exhibition',
      typeLabel: '전시',
      phase: state === 'current' ? 'ongoing' : state,
      year,
      monthDay: `${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`,
      month,
      day,
      period: periodText(promotion),
      place: venue,
      organizer,
      link: null,
      poster: promotionPoster(promotion),
    }
  })
}
