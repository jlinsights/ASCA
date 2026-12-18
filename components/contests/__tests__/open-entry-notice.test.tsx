import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import {
  FIXED_KRW_PER_USD,
  entryFeeTotals,
  OPEN_ENTRY_COPY,
  OPEN_ENTRY_EMAIL,
  OpenEntryNotice,
  PAYPAL_ENTRY_FEE_LINKS,
  toUsd,
} from '../open-entry-notice'

function renderNotice(lang: 'ko' | 'en' | 'ja' | 'zh', moreHref = '/contests#how') {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <OpenEntryNotice moreHref={moreHref} />
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
})

describe('OpenEntryNotice', () => {
  it('국적과 관계없이 응모할 수 있다는 제목과 해외 출품 조건 다섯 가지를 보인다', async () => {
    renderNotice('ko')
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: '국적과 관계없이 누구나 응모할 수 있습니다',
      })
    ).toBeInTheDocument()
    for (const label of ['출품료', '작품 접수', '심사', '작품 반송', '상금']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    expect(screen.getByText(/PayPal로 미국 달러 결제/)).toBeInTheDocument()
    expect(screen.getByText(/영어·일본어·중국어로도 문의/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: OPEN_ENTRY_EMAIL })).toHaveAttribute(
      'href',
      'mailto:info@orientalcalligraphy.org'
    )
    expect(screen.getByRole('link', { name: '해외 출품 안내 전체 보기' })).toHaveAttribute(
      'href',
      '/contests#how'
    )
  })

  it.each(['en', 'ja', 'zh'] as const)(
    '%s: 그 언어로 보이고 자세한 안내는 그 언어 공모전 화면으로 간다',
    async lang => {
      renderNotice(lang)
      const copy = OPEN_ENTRY_COPY[lang]
      expect(await screen.findByRole('heading', { level: 2, name: copy.title })).toBeInTheDocument()
      expect(screen.getAllByText(/PayPal/).length).toBeGreaterThan(0)
      expect(screen.getByRole('link', { name: OPEN_ENTRY_EMAIL })).toHaveAttribute(
        'href',
        `mailto:${OPEN_ENTRY_EMAIL}`
      )
      expect(screen.getByRole('link', { name: copy.more })).toHaveAttribute(
        'href',
        `/${lang}/contests#how`
      )
    }
  )

  it('공모전 화면 안에서는 같은 화면의 해외 출품 안내로 간다', async () => {
    renderNotice('en', '#how')
    expect(await screen.findByRole('link', { name: OPEN_ENTRY_COPY.en.more })).toHaveAttribute(
      'href',
      '#how'
    )
  })

  it('네 언어 모두 조건 다섯 가지를 같은 순서로 싣는다', () => {
    for (const copy of Object.values(OPEN_ENTRY_COPY)) {
      expect(copy.items).toHaveLength(5)
      expect(copy.items[0]?.[1]).toContain('405')
      expect(copy.items[0]?.[1]).toContain('338')
      expect(copy.items[1]?.[1]).toMatch(/2027/)
      expect(copy.ask.split('{email}')).toHaveLength(2)
    }
  })

  it.each(['ko', 'en', 'ja', 'zh'] as const)(
    '%s: PayPal 출품료 버튼 두 개가 각 결제 링크를 새 창으로 연다',
    async lang => {
      renderNotice(lang)
      const copy = OPEN_ENTRY_COPY[lang]
      expect(
        await screen.findByRole('heading', { level: 3, name: copy.pay.title })
      ).toBeInTheDocument()
      const general = screen.getByRole('link', { name: new RegExp(copy.pay.general) })
      const student = screen.getByRole('link', { name: new RegExp(copy.pay.student) })
      expect(general).toHaveAttribute('href', PAYPAL_ENTRY_FEE_LINKS.general)
      expect(student).toHaveAttribute('href', PAYPAL_ENTRY_FEE_LINKS.student)
      for (const link of [general, student]) {
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      }
      expect(screen.getByText(copy.pay.separate)).toBeInTheDocument()
    }
  )

  it('결제 링크는 PayPal 결제 주소이고, 네 언어 모두 별도 청구 안내를 싣는다', () => {
    for (const url of Object.values(PAYPAL_ENTRY_FEE_LINKS)) {
      expect(url).toMatch(/^https:\/\/www\.paypal\.com\/ncp\/payment\/[A-Z0-9-]+$/)
    }
    for (const copy of Object.values(OPEN_ENTRY_COPY)) {
      expect(copy.pay.separate).toContain('書境')
      expect(copy.pay.separate).toContain('PayPal')
    }
  })

  it('출품료 합계는 PayPal 수수료를 얹은 금액이고 결제 링크 옵션과 같다', () => {
    expect(entryFeeTotals('general')).toEqual([53, 97, 141, 185, 229, 273, 317, 361, 405])
    expect(entryFeeTotals('student')).toEqual([45, 81, 118, 155, 191, 228, 264, 301, 338])
  })

  it('별도 청구 금액은 1,300원 = USD 1로 환산하고 PayPal 수수료를 얹어 1달러 단위로 올린다', () => {
    expect(FIXED_KRW_PER_USD).toBe(1300)
    expect(toUsd(100_000)).toBe(81)
    expect(toUsd(90_000)).toBe(73)
    expect(toUsd(200_000)).toBe(162)
    expect(toUsd(190_000)).toBe(154)
    expect(toUsd(180_000)).toBe(146)
    expect(toUsd(160_000)).toBe(130)
    expect(toUsd(140_000)).toBe(113)
    expect(toUsd(120_000)).toBe(97)
    expect(toUsd(80_000)).toBe(65)
    expect(toUsd(60_000)).toBe(49)
  })

  it.each(['ko', 'en', 'ja', 'zh'] as const)(
    '%s: 초대작가전·표구비·「書境」 부스 USD 금액 세 줄을 보인다',
    async lang => {
      renderNotice(lang)
      const copy = OPEN_ENTRY_COPY[lang]
      expect(await screen.findByText(copy.pay.fees.title)).toBeInTheDocument()
      expect(copy.pay.fees.title).toContain('1,300')
      const rows = copy.pay.fees.rows(krw => `USD ${toUsd(krw)}`)
      expect(rows).toHaveLength(3)
      expect(rows[0][1]).toContain('USD 81')
      expect(rows[0][1]).toContain('USD 154')
      expect(rows[1][1]).toContain('USD 97/81')
      expect(rows[1][1]).toContain('USD 65/49')
      expect(rows[2][1]).toContain('USD 146/130')
      expect(rows[2][1]).toContain('USD 97/81')
      for (const [label, value] of rows) {
        expect(screen.getByText(label)).toBeInTheDocument()
        expect(screen.getByText(value)).toBeInTheDocument()
      }
    }
  )
})
