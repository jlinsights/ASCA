import { render, screen, within } from '@testing-library/react'
import Calendar2027Page, { metadata } from '../page'
import {
  CALENDAR_2027,
  CALENDAR_EVENT_ROW,
  GIFT_TIERS,
  WAYS,
  calendarDescription,
  isCalendarEventOpen,
} from '../_components/calendar-2027-data'

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/components/events/calendar-flipbook', () => ({ CalendarFlipbook: () => null }))

describe('2027 캘린더 증정 행사 페이지', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-01T12:00:00+09:00') })
    render(<Calendar2027Page />)
  })
  afterEach(() => jest.useRealTimers())

  it('신청 기간을 요일과 함께 보여 준다', () => {
    expect(screen.getByText('10월 25일(일) – 12월 15일(화) 18:00')).toBeInTheDocument()
  })

  it('참여 방법은 모두 싣고, 안내 페이지로 잇는다', () => {
    for (const way of WAYS) {
      expect(screen.getByText(way.title)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: `${way.linkLabel} →` })).toHaveAttribute(
        'href',
        way.href
      )
    }
  })

  it('내린 대만 기행을 참여 방법·증정 기준·문답·설명 어디에도 싣지 않는다', () => {
    const trip = /대만|기행|분납금/
    expect(document.body.textContent).not.toMatch(trip)
    expect(metadata.description).not.toMatch(trip)
    expect(calendarDescription(true)).not.toMatch(trip)
    expect(CALENDAR_EVENT_ROW.summary).not.toMatch(trip)
  })

  it('안내하는 참여 방법의 수가 목록과 맞는다', () => {
    expect(WAYS).toHaveLength(3)
    expect(screen.getByText(/아래 세 가지 가운데 하나 이상/)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/4가지/)
  })

  it('증정 기준 표에 모든 등급이 있다', () => {
    const table = screen.getByRole('table', { name: '캘린더 증정 기준' })
    for (const tier of GIFT_TIERS) {
      expect(within(table).getByText(tier.tier)).toBeInTheDocument()
    }
  })

  it('신청서와 납부는 새 창으로 연다', () => {
    const forms = screen.getAllByRole('link', { name: /신청서 작성하기/ })
    expect(forms[0]).toHaveAttribute('href', CALENDAR_2027.formUrl)
    expect(forms[0]).toHaveAttribute('target', '_blank')
    expect(screen.getAllByRole('link', { name: /온라인 납부/ })[0]).toHaveAttribute(
      'href',
      CALENDAR_2027.payUrl
    )
  })

  it('목차의 모든 항목이 페이지 안 구역을 가리킨다', () => {
    const toc = screen
      .getAllByRole('link')
      .filter(link => link.getAttribute('href')?.startsWith('#'))
    expect(toc.length).toBe(5)
    for (const link of toc) {
      expect(document.getElementById(link.getAttribute('href')!.slice(1))).not.toBeNull()
    }
  })
})

describe('2027 캘린더 증정 행사 페이지 — 신청 마감 뒤', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-15T18:00:00+09:00') })
    render(<Calendar2027Page />)
  })
  afterEach(() => jest.useRealTimers())

  it('신청서·납부 버튼과 입금 계좌를 거두고 마감을 알린다', () => {
    expect(screen.queryByRole('link', { name: /신청서 작성하기/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /온라인 납부/ })).not.toBeInTheDocument()
    expect(document.body.textContent).not.toContain(CALENDAR_2027.account.number)
    expect(screen.getAllByText(/2026년 12월 15일\(화\) 18:00에 신청을 마감했습니다/)).toHaveLength(
      2
    )
  })

  it('이미 신청한 분이 물어볼 곳을 잇는다', () => {
    expect(screen.getByRole('link', { name: '사무국 문의' })).toHaveAttribute('href', '#contact')
  })
})

describe('calendarDescription', () => {
  it('마감 뒤에는 신청할 수 있다고 말하지 않는다', () => {
    expect(calendarDescription(true)).toContain('신청할 수 있습니다')
    expect(calendarDescription(false)).not.toContain('신청할 수 있습니다')
    expect(calendarDescription(false)).toContain('마감했습니다')
  })
})

describe('isCalendarEventOpen', () => {
  it('신청 마감 시각(KST)까지만 연다', () => {
    expect(isCalendarEventOpen(new Date('2026-12-15T17:59:00+09:00'))).toBe(true)
    expect(isCalendarEventOpen(new Date('2026-12-15T18:00:00+09:00'))).toBe(false)
  })
})
