import { render, screen } from '@testing-library/react'
import PrivacyPolicyPage from '../privacy-policy/page'

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/components/layout/page-hero', () => ({
  PageHero: ({ title }: { title: string }) => <h1>{title}</h1>,
  HeroFacts: () => null,
}))

// 신규 가입을 도너스로 보내므로(/api/cron/donus-signups) 처리방침에 수탁자로 공개한다(개인정보보호법 제26조)
describe('privacy policy — processing entrustment', () => {
  it('names Donus as the processor in article 9, between articles 8 and 10', () => {
    render(<PrivacyPolicyPage />)
    const headings = screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent ?? '')
    const at = (prefix: string) => headings.findIndex(h => h.startsWith(prefix))
    expect(at('제9조 개인정보 처리업무의 위탁')).toBeGreaterThan(at('제8조'))
    expect(at('제9조')).toBeLessThan(at('제10조'))
    expect(screen.getByText(/수탁자: 도너스\(Donus/)).toBeInTheDocument()
  })

  // 온라인 신청서 요약 메일이 Brevo(프랑스)로 나가므로 수탁자·국외 이전을 공개한다(제26조·제28조의8)
  it('names Brevo as a processor with the overseas transfer and the application retention period', () => {
    render(<PrivacyPolicyPage />)
    expect(screen.getByText(/수탁자: Brevo SAS\(프랑스/)).toBeInTheDocument()
    expect(screen.getByText(/이전되는 국가: 프랑스/)).toBeInTheDocument()
    expect(
      screen.getByText(/추천·초대작가 신청, 위원 위촉 지원 및 공모전 출품원서:/)
    ).toBeInTheDocument()
  })
})
