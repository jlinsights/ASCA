import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { OverseasInquiryNote } from '../overseas-inquiry-note'

function renderNote(lang: 'ko' | 'en' | 'ja' | 'zh') {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <OverseasInquiryNote />
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
})

describe('OverseasInquiryNote — 해외 방문자 문의 안내', () => {
  it('한국어 화면은 한국어 문장에 메일 링크를 달고, 영어를 한 줄 작게 덧붙인다', async () => {
    const { container } = renderNote('ko')
    expect(
      await screen.findByText(/해외에서 전시 관람이나 공모전 출품을 문의하실 분은/)
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'info@orientalcalligraphy.org' })).toHaveAttribute(
      'href',
      'mailto:info@orientalcalligraphy.org'
    )
    const english = container.querySelector('p[lang="en"]')
    expect(english).toHaveClass('asca-overseas-note__en')
    expect(english).toHaveTextContent(/For visitors from abroad/)
  })

  it('영어 화면은 영어 한 문단만 보인다', async () => {
    const { container } = renderNote('en')
    // 첫 렌더는 한국어다 — 영어 화면에만 있는 굵은 제목이 나온 뒤에 센다
    expect(await screen.findByText('For visitors from abroad.')).toBeInTheDocument()
    expect(container.querySelectorAll('p')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'info@orientalcalligraphy.org' })).toBeInTheDocument()
  })
})
