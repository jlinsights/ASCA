import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { OPEN_ENTRY_COPY, OPEN_ENTRY_EMAIL, OpenEntryNotice } from '../open-entry-notice'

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
      expect(copy.items[0]?.[1]).toContain('USD 50')
      expect(copy.items[1]?.[1]).toMatch(/2027/)
      expect(copy.ask.split('{email}')).toHaveLength(2)
    }
  })
})
