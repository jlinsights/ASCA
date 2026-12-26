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
    expect(screen.getByText(/수탁자\(신청서 메일 발송\): Brevo SAS\(프랑스/)).toBeInTheDocument()
    expect(
      screen.getByText(/이전되는 국가: 프랑스 \/ 이용 목적: 신청 내용의 사무국/)
    ).toBeInTheDocument()
    expect(screen.getByText(/추천·초대작가 신청 및 위원 위촉 지원:/)).toBeInTheDocument()
    // 출품원서는 홈페이지에 저장하지 않고 메일로만 접수하므로 자동 삭제 대상이 아니다
    expect(
      screen.getByText(/공모전 출품원서\(우편·방문·온라인 공통\):/).parentElement
    ).toHaveTextContent('온라인 원서는 홈페이지에 저장하지 않고 사무국 메일함에만 보관')
    expect(
      screen.getByText(/공모전 출품원서\(우편·방문·온라인 공통\):/).parentElement
    ).toHaveTextContent('해당 공모전 종료일로부터 3년')
    expect(screen.getByText(/출품 작품 정보 포함/)).toBeInTheDocument()
  })

  // 발송 업체를 바꿔도 고칠 곳이 수탁자·이전받는 자 두 줄뿐이도록, 업체명은 업체마다 그 두 줄에만 둔다
  it.each([
    ['Brevo', /brevo/i, /^수탁자\(신청서 메일 발송\): /, /^이전받는 자\(신청서 메일\): /],
    ['Resend', /resend/i, /^수탁자\(인증 메일 발송\): /, /^이전받는 자\(인증 메일\): /],
    ['Supabase', /supabase/i, /^수탁자\(회원 DB\): /, /^이전받는 자\(회원 DB\): /],
    ['Vercel', /vercel/i, /^수탁자\(홈페이지 서버\): /, /^이전받는 자\(홈페이지 서버\): /],
    [
      'Cloudflare',
      /cloudflare/i,
      /^수탁자\(자동 가입 방지\): /,
      /^이전받는 자\(자동 가입 방지\): /,
    ],
    ['Tally', /tally/i, /^수탁자\(온라인 양식\): /, /^이전받는 자\(온라인 양식\): /],
  ])('names %s only where the law requires it', (_name, vendor, processor, recipient) => {
    const { container } = render(<PrivacyPolicyPage />)
    const article9 = [...container.querySelectorAll('h2')].find(h =>
      h.textContent?.startsWith('제9조')
    )!.parentElement!
    const lines = [...article9.querySelectorAll('p, li')]
      .map(el => el.textContent ?? '')
      .filter(text => vendor.test(text))
    expect(lines).toHaveLength(2)
    expect(lines[0]).toMatch(processor)
    expect(lines[1]).toMatch(recipient)
  })

  // 출품원서는 종이(우편·방문) 접수가 주 경로다 — 목적·항목·파기가 종이 원서에도 걸리고, 메일 위탁은 온라인만이다
  it('covers paper entry forms and limits the mail processor to online forms', () => {
    render(<PrivacyPolicyPage />)
    expect(screen.getByText(/5\. 공모전 출품과 작가·위원 신청의 접수/)).toBeInTheDocument()
    expect(
      screen.getByText(/③ 공모전 출품원서는 우편·방문으로 내는 종이 원서와/)
    ).toBeInTheDocument()
    expect(screen.getByText(/우편·방문으로 낸 종이 원서는\s*위탁하지 않음/)).toBeInTheDocument()
    expect(screen.getByText(/분쇄하거나 소각/)).toBeInTheDocument()
    // 가입 확인·비밀번호 재설정 메일은 Supabase Auth SMTP 설정대로 Resend(미국)로 나간다
    expect(
      screen.getByText(/수탁자\(인증 메일 발송\): Resend\(Plus Five Five, Inc\., 미국/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/이전되는 국가: 미국 \/ 이용 목적: 회원 인증 메일 발송/)
    ).toBeInTheDocument()
  })

  // 회원 DB(Supabase)와 서버(Vercel, 미국 iad1 리전)도 개인정보를 처리하므로 수탁자·국외 이전으로 공개한다
  it('names the database and hosting processors with their overseas transfer', () => {
    render(<PrivacyPolicyPage />)
    expect(
      screen.getByText(/수탁자\(회원 DB\): Supabase Pte\. Ltd\.\(싱가포르/)
    ).toBeInTheDocument()
    expect(screen.getByText(/데이터 저장 위치는 대한민국 서울/)).toBeInTheDocument()
    expect(screen.getByText(/수탁자\(홈페이지 서버\): Vercel Inc\.\(미국/)).toBeInTheDocument()
    expect(
      screen.getByText(/이전되는 국가: 미국 \/ 이용 목적: 홈페이지 운영과 요청 처리/)
    ).toBeInTheDocument()
  })

  // 가입·로그인 화면의 Turnstile 이 IP·브라우저 정보를 Cloudflare(미국)로 보내므로 수탁자·국외 이전으로 공개한다
  it('names Cloudflare Turnstile as the bot-check processor with its overseas transfer', () => {
    render(<PrivacyPolicyPage />)
    expect(
      screen.getByText(/수탁자\(자동 가입 방지\): Cloudflare, Inc\.\(미국/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/위탁하는 항목: 해당 화면에 접속한 기기의 IP 주소와 브라우저/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/이전되는 국가: 미국 \/ 이용 목적: 회원 가입·로그인 화면의 자동 가입 방지/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/브라우저\s+정보\(가입·로그인 시 자동 가입 방지 확인\)/)
    ).toBeInTheDocument()
  })

  // 교류 기행 의견 조사는 Tally(벨기에)가 이름·휴대전화를 받아 보관한다
  it('discloses the exchange trip survey: purpose, items, retention and overseas transfer', () => {
    render(<PrivacyPolicyPage />)
    expect(screen.getByText(/^6\. 의견 조사/)).toBeInTheDocument()
    expect(screen.getByText(/필수항목 - 이름, 휴대전화번호, 협회와의 관계/)).toBeInTheDocument()
    expect(
      screen.getByText('2027 하반기 교류 기행 의견 조사:', { exact: true }).parentElement
    ).toHaveTextContent('기행 종료 후 1년 또는 동의 철회 시까지')
    expect(screen.getByText(/이전되는 국가: 벨기에/)).toBeInTheDocument()
  })

  // 서예강좌 입회원서(wvDE8D)와 캘린더 증정 신청서(bZ5pkE)도 Tally 로 받는다 — 항목·기간은 각 양식의 동의문과 같게 둔다
  it('discloses the academy enrolment and calendar gift forms collected through Tally', () => {
    const { container } = render(<PrivacyPolicyPage />)
    expect(screen.getByText(/^7\. 서예강좌 입회 접수/)).toBeInTheDocument()
    expect(screen.getByText(/^8\. 2027 캘린더 증정 행사 운영/)).toBeInTheDocument()
    expect(screen.getByText('서예강좌 온라인 입회원서:').parentElement).toHaveTextContent(
      '수집일로부터 5년'
    )
    expect(screen.getByText('2027 캘린더 증정 행사 신청서:').parentElement).toHaveTextContent(
      '2027년 3월 31일까지'
    )
    expect(container).toHaveTextContent(
      '위탁업무: 2027 하반기 교류 기행 의견 조사, 서예강좌 온라인 입회원서, 2027 캘린더 증정 행사 신청서'
    )
  })

  // GA4·Meta 픽셀(components/third-party/analytics-tags.tsx)은 운영사가 직접 수집한다 — 위탁(제9조)이 아니라
  // 제13조 행태정보로 수집 도구·운영사·국외 이전·거부 방법을 공개한다
  it('discloses the analytics and ad-measurement tags as behavioral data in article 13', () => {
    const { container } = render(<PrivacyPolicyPage />)
    const card = (prefix: string) =>
      [...container.querySelectorAll('h2')]
        .find(h => h.textContent?.startsWith(prefix))!
        .closest('.p-6')!
    const article13 = card('제13조')
    expect(article13).toHaveTextContent('Google Analytics — Google LLC')
    expect(article13).toHaveTextContent('Meta 픽셀 — Meta Platforms, Inc.')
    expect(article13).toHaveTextContent('이전되는 국가: 미국 / 이용 목적: 홈페이지 방문 통계')
    expect(article13).toHaveTextContent('tools.google.com/dlpage/gaoptout')
    expect(article13).toHaveTextContent('거부해도 홈페이지 이용에는 제한이 없습니다')
    expect(card('제9조')).not.toHaveTextContent(/Google LLC|Meta Platforms/)
  })
})
