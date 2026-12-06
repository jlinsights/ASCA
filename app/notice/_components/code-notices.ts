import {
  calendarNoticeRow,
  isCalendarEventOpen,
} from '@/app/events/calendar-2027/_components/calendar-2027-data'
import { memberExhibitionNoticeRows } from '@/app/exhibitions/_data/member-exhibition-rows'
import type { NoticeRow } from '@/lib/notices/notice-view'

/**
 * 공지 표(notices) 밖에서 코드로 둔 안내를 공지 목록에 합친다 — 2027 캘린더 증정 행사와
 * 협회 정회원 이사 전시(전시 홍보의 게재 기간을 따른다, 2026-12-06).
 * 행사 페이지·홈·행사 목록과 같은 마감(isCalendarEventOpen)을 따르고, 게시일 순서를 지킨다(2026-11-04).
 */
export function withCodeNotices(
  rows: readonly NoticeRow[],
  today: string,
  now: Date = new Date()
): NoticeRow[] {
  const extra = [
    ...(isCalendarEventOpen(now) ? [calendarNoticeRow(today)] : []),
    ...memberExhibitionNoticeRows(today),
  ]
  // 정렬은 안정적이라 같은 날 공지끼리는 표에서 읽은 순서가 남는다
  return [...extra, ...rows].sort((a, b) => b.published.localeCompare(a.published))
}
