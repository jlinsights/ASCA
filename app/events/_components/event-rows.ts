import type { Event } from '@/lib/types/cms-legacy'
import { EVENT_LINKS, type EventLink } from '@/lib/events/event-links'
import {
  EVENT_TYPE_LABELS,
  eventPeriod,
  eventPhase,
  kstDate,
  parseEventContent,
  type EventPhase,
} from '@/lib/events/event-view'

/**
 * 목록 한 줄에 필요한 값 — 날짜 문자열은 서버에서 한국 날짜로 만들어 넘긴다.
 * 브라우저 시간대로 다시 계산하면 해외 접속자에게 날짜가 어긋난다.
 */
export interface EventRow {
  id: string
  title: string
  summary: string
  type: string
  typeLabel: string
  /** 유형 칸 번역 키 — 없으면 evType_<type> */
  typeLabelKey?: string
  phase: EventPhase
  year: number
  /** 'MM.DD' — 지난 행사 줄의 날짜 칸 */
  monthDay: string
  /** 큰 날짜 칸 — 예정 행사 */
  month: number
  day: number
  period: string
  place: string
  organizer: string
  link: EventLink | null
  /** 상세 주소 — 없으면 /events/{id} (정적 안내 페이지용) */
  href?: string
  /** 포스터 이미지(내부 경로) — 정회원 전시처럼 코드로 둔 행사만 가진다 */
  poster?: string
}

type Translate = (key: string) => string

/** 유형 칸 글자 — 표에 없는 유형(키 그대로 돌아옴)은 한국어 원문 */
export function eventTypeText(
  row: Pick<EventRow, 'type' | 'typeLabel' | 'typeLabelKey'>,
  t: Translate
): string {
  const key = row.typeLabelKey ?? `evType_${row.type}`
  const text = t(key)
  return text === key ? row.typeLabel : text
}

export function toEventRow(event: Event, today: string): EventRow {
  const start = kstDate(event.event_date)
  const [year, month, day] = start.split('-').map(Number) as [number, number, number]
  return {
    id: event.id,
    title: event.title,
    summary: parseEventContent(event.content, event.description ?? '').lead,
    type: event.event_type,
    typeLabel: EVENT_TYPE_LABELS[event.event_type] ?? '행사',
    phase: eventPhase(event, today),
    year,
    monthDay: start.slice(5).replace('-', '.'),
    month,
    day,
    period: eventPeriod(event),
    place: event.location?.trim() || event.venue?.trim() || '',
    organizer: event.organizer?.trim() || '',
    link: EVENT_LINKS[event.id] ?? null,
  }
}
