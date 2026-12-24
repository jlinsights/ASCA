import { render } from '@testing-library/react'
import type { Language } from '@/lib/i18n/types'
import { SIMPLIFIED_ONLY_CHARS } from '@/lib/i18n/simplified-only'
import { ENTRY_FEES, AWARDS } from '@/app/application/_components/application-data'
import { ContestsView } from '../_components/contests-view'
import { Daejeon23HubView } from '../23/_components/daejeon-23-hub-view'
import { GUIDELINE_COPY } from '../_components/contest-23-copy'
import { contestDate, editionLabel, parseManwon } from '../_components/contest-i18n'
import { OFFICE_EN } from '@/lib/content/contact-info'
import { KRW_PAY_COPY } from '@/components/contests/krw-pay-note'

let language: Language = 'ko'
jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({ t: (key: string) => key, language }),
}))
jest.mock('@/components/contests/contest-flipbook', () => ({
  ContestFlipbook: () => null,
  CONTEST_FLIPBOOK_URL: 'https://online.fliphtml5.com/orientalcalligraphy/ulsw/',
  contestFlipbookUrl: () => 'https://online.fliphtml5.com/orientalcalligraphy/ulsw/',
}))

const FOREIGN = ['en', 'ja', 'zh'] as const
const HANGUL = /[가-힣]/g

/** lang='ko' 로 표시한 곳(우편 주소·예금주·사이트 FAQ 등)을 빼고 화면에 남은 한글 */
function hangulOutsideKo(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement
  clone.querySelectorAll('[lang="ko"]').forEach(node => node.remove())
  return clone.textContent?.match(HANGUL) ?? []
}

function renderBoth(lang: Language) {
  language = lang
  const contests = render(<ContestsView />)
  const hub = render(<Daejeon23HubView calendarOpen />)
  return [contests.container, hub.container] as const
}

describe('공모전 날짜 표기', () => {
  it.each([
    ['en', 'Sun, Jan 31, 2027'],
    ['ja', '2027年1月31日(日)'],
    ['zh', '2027年1月31日(週日)'],
    ['ko', '2027년 1월 31일(일)'],
  ] as const)('%s', (lang, label) => {
    expect(contestDate('2027-01-31', lang)).toBe(label)
  })

  it('연도를 뺄 수 있다', () => {
    expect(contestDate('2027-04-30', 'en', false)).toBe('Fri, Apr 30')
  })

  it('회차 서수', () => {
    expect([1, 2, 3, 11, 12, 13, 21, 22, 23].map(n => editionLabel(n, 'en'))).toStrictEqual([
      '1st',
      '2nd',
      '3rd',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
    ])
  })
})

describe('공모요강 번역은 원본과 같은 사실을 쓴다', () => {
  it.each(FOREIGN)('%s — 표의 행 수가 한국어와 같다', lang => {
    const ko = GUIDELINE_COPY.ko
    const copy = GUIDELINE_COPY[lang]
    expect(copy.next.rows).toHaveLength(ko.next.rows.length)
    expect(copy.entry.rules).toHaveLength(ko.entry.rules.length)
    expect(copy.entry.divisions).toHaveLength(ko.entry.divisions.length)
    expect(copy.specs.rows).toHaveLength(ko.specs.rows.length)
    expect(copy.how.rules).toHaveLength(ko.how.rules.length)
    expect(copy.prizes.rows).toHaveLength(ko.prizes.rows.length)
    expect(copy.notice.items).toHaveLength(ko.notice.items.length)
  })

  it('영문 출품료·상금은 원본 금액과 같다', () => {
    const fees = GUIDELINE_COPY.en.fees.rows
    ENTRY_FEES.forEach((row, index) => {
      const amount = parseManwon(row.cells[1] ?? '')!
      expect(fees[index]?.cells[1]).toBe(`KRW ${amount.toLocaleString('en-US')}`)
    })
    expect(GUIDELINE_COPY.en.prizes.rows[0]?.cells[3]).toContain(
      (parseManwon(AWARDS[0]!.prize)! as number).toLocaleString('en-US')
    )
  })
})

describe('번역 화면에 한국어가 새지 않는다', () => {
  // 검사가 실제로 한글을 세는지 — 한국어 화면에서는 많이 나와야 한다
  it('ko 대조군에는 한글이 있다', () => {
    for (const container of renderBoth('ko')) {
      expect(hangulOutsideKo(container).length).toBeGreaterThan(100)
    }
  })

  it.each(FOREIGN)('%s 화면의 lang=ko 밖 한글은 0', lang => {
    for (const container of renderBoth(lang)) {
      expect(hangulOutsideKo(container).join('')).toBe('')
    }
  })

  it('zh 화면에 간체 전용 글자가 없다', () => {
    const text = renderBoth('zh')
      .map(container => container.textContent ?? '')
      .join('')
    expect(SIMPLIFIED_ONLY_CHARS.filter(char => text.includes(char))).toStrictEqual([])
  })
})

describe('접수처 영문 주소', () => {
  it.each(FOREIGN)('%s: 한글 접수처 바로 아래에 영문 주소를 둔다', lang => {
    for (const container of renderBoth(lang)) {
      const korean = Array.from(container.querySelectorAll('[lang="ko"]')).find(node =>
        node.textContent?.includes('호국로 860')
      )
      if (!korean) continue
      const english = korean.nextElementSibling?.nextElementSibling
      expect(korean.nextElementSibling?.tagName).toBe('BR')
      expect(english?.getAttribute('lang')).toBe('en')
      expect(english?.textContent).toContain(OFFICE_EN)
    }
  })

  it.each(FOREIGN)('%s: 접수처가 실제로 화면에 나온다', lang => {
    const found = renderBoth(lang).some(container => container.textContent?.includes(OFFICE_EN))
    expect(found).toBe(true)
  })
})

describe('해외 출품 PayPal 안내 위치', () => {
  it.each(['ko', ...FOREIGN] as Language[])(
    '%s: 맨 위가 아니라 출품료 절의 국내 안내·원화 납부 안내 바로 아래에 있다',
    lang => {
      language = lang
      const { container } = render(<ContestsView />)
      const notice = container.querySelector('.asca-apply__open-entry') as HTMLElement
      const fees = container.querySelector('#fees') as HTMLElement
      expect(fees.contains(notice)).toBe(true)
      const krw = notice.previousElementSibling as HTMLElement
      expect(krw.className).toContain('asca-apply__krw-pay')
      const pay = krw.querySelector('a') as HTMLAnchorElement
      expect(pay.getAttribute('href')).toBe('https://secure.donus.org/orientalcalligraphy/pay')
      // 문장 속 링크가 아니라 눈에 띄는 버튼으로
      expect(pay.className).toContain('asca-apply__krw-pay-btn')
      expect(pay.textContent).toContain(KRW_PAY_COPY[lang].cta)
      // 출품료 표와 표구비 표를 /application 처럼 나란히 둔 뒤에 온다
      const split = krw.previousElementSibling as HTMLElement
      expect(split.className).toContain('asca-apply__split')
      expect(split.querySelectorAll('table')).toHaveLength(2)
      const toc = container.querySelector('.asca-apply__body')?.firstElementChild
      expect(toc?.nextElementSibling?.className ?? '').not.toContain('asca-apply__open-entry')
    }
  )
})

describe('공모요강 ‘해외 출품’ 조건은 한 줄씩 읽힌다', () => {
  it.each(['ko', ...FOREIGN] as Language[])('%s: 조건 여섯 줄, 옛 ‘맨 위 안내’ 문구 없음', lang => {
    language = lang
    const { container } = render(<ContestsView />)
    const how = container.querySelector('#how') as HTMLElement
    const points = how.querySelectorAll('.asca-apply__rule-points li')
    expect(points).toHaveLength(6)
    expect(how.textContent).not.toMatch(/위 안내 상자|top of this page|ページ上部|本頁上方/)
    expect(how.textContent).toContain('USD 53')
  })
})

// 2026-12 이사회 확정: 이의신청은 결과 공지 후 7일 이내 서면, 심사 절차상의 오류에 한함
describe('유의사항 5번 — 이의신청 범위', () => {
  it.each([
    [
      'ko',
      '결과 공지일부터 7일 이내에 서면으로 접수',
      '심사 절차상의 오류에 한합니다',
      '예술적 판단 자체는 이의신청 대상이 아닙니다',
    ],
    [
      'en',
      'accepted in writing within 7 days of the announcement',
      'limited to procedural errors in the judging',
      'artistic judgment itself is not subject to objection',
    ],
    [
      'ja',
      '結果発表日から7日以内に書面で受け付け',
      '審査手続き上の誤りに限ります',
      '芸術的判断そのものは異議申立ての対象となりません',
    ],
    [
      'zh',
      '於結果公告日起7日內以書面受理',
      '僅限於審查程序上的錯誤',
      '藝術判斷本身不在異議申請範圍內',
    ],
  ] as const)(
    '%s: 7일 서면 접수와 절차 오류 한정이 함께 적혀 있다',
    (lang, deadline, scope, artistic) => {
      const fifth = GUIDELINE_COPY[lang].notice.items[4]
      expect(fifth).toContain(deadline)
      expect(fifth).toContain(scope)
      expect(fifth).toContain(artistic)
    }
  )
})
