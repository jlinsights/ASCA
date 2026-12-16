import { render, screen, waitFor } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { AuthShell } from '../auth-shell'
import { setTestLanguage } from '@/lib/i18n/testing'

const mockImageProps: Record<string, unknown>[] = []

jest.mock('next/image', () => ({
  __esModule: true,
  default: (allProps: Record<string, unknown>) => {
    mockImageProps.push(allProps)
    const { fill: _fill, priority: _priority, preload: _preload, ...props } = allProps
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} />
  },
}))

function renderShell(variant: 'sign-in' | 'sign-up', lang = 'ko') {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <AuthShell variant={variant}>
        <div data-testid='auth-form' />
      </AuthShell>
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
  mockImageProps.length = 0
})

describe('AuthShell', () => {
  it('로그인: 제목·위젯·작품 캡션을 보여 준다', async () => {
    renderShell('sign-in')
    expect(
      await screen.findByRole('heading', { level: 1, name: '다시 오셨군요' })
    ).toBeInTheDocument()
    expect(screen.getByTestId('auth-form')).toBeInTheDocument()
    expect(screen.getByText('立春大吉 建陽多慶')).toBeInTheDocument()
  })

  it('회원가입: 협회 표어를 캡션으로 쓴다', async () => {
    renderShell('sign-up')
    expect(
      await screen.findByRole('heading', { level: 1, name: '협회와 함께 쓰는 글씨' })
    ).toBeInTheDocument()
    expect(screen.getByText('法古創新 · 人書俱老')).toBeInTheDocument()
  })

  it('반대편 화면으로 가는 링크와 약관 링크가 있다', async () => {
    renderShell('sign-in')
    expect(await screen.findByRole('link', { name: '회원가입' })).toHaveAttribute(
      'href',
      '/sign-up'
    )
    expect(screen.getByRole('link', { name: '이용약관' })).toHaveAttribute(
      'href',
      '/terms-of-service'
    )
    expect(screen.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute(
      'href',
      '/privacy-policy'
    )
  })

  it('작품 패널은 캡션으로 이름이 붙는다', async () => {
    renderShell('sign-in')
    const figure = await screen.findByRole('figure')
    expect(figure).toHaveAccessibleName(/立春大吉/)
  })

  it.each(['en', 'ja', 'zh'])('%s: 셸 문구에 한글이 없다', async lang => {
    const { container } = renderShell('sign-up', lang)
    // 저장된 언어는 마운트 뒤 effect 로 적용되므로 전환이 끝날 때까지 기다린다.
    await waitFor(() => expect(container.textContent).not.toMatch(/[가-힣]/))
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('')
  })
})

// 모바일 /sign-in 의 LCP 가 이 사진이다. Next 16 의 priority(폐지 예정)는 미리 받기 링크를 걸어도 우선순위가 Low 라
// Lighthouse 에서 사진을 3초 넘게 늦게 받았다(2026-12-02) — preload + fetchPriority high 로 바로 받게 한다.
describe('AuthShell LCP 사진', () => {
  it('미리 받고 높은 우선순위로 받는다', async () => {
    renderShell('sign-in')
    await screen.findByRole('heading', { level: 1, name: '다시 오셨군요' })
    const art = mockImageProps.find(p => String(p.src).includes('/images/programs/'))
    expect(art).toBeDefined()
    expect(art).toMatchObject({ preload: true, fetchPriority: 'high' })
    expect(art).not.toHaveProperty('priority')
  })
})

describe('AuthShell — 돌아올 주소', () => {
  const navigation = jest.requireMock('next/navigation') as {
    useSearchParams: () => URLSearchParams
  }
  const original = navigation.useSearchParams
  afterEach(() => {
    navigation.useSearchParams = original
  })

  it('로그인↔가입 전환 링크에 next 를 그대로 넘긴다', async () => {
    navigation.useSearchParams = () => new URLSearchParams('next=/artists/jeongam')
    renderShell('sign-in')
    expect(await screen.findByRole('link', { name: '회원가입' })).toHaveAttribute(
      'href',
      '/sign-up?next=%2Fartists%2Fjeongam'
    )
  })

  it('다른 사이트 주소는 받지 않고 기본 주소로 바꾼다', async () => {
    navigation.useSearchParams = () => new URLSearchParams('next=//evil.example')
    renderShell('sign-up')
    expect(await screen.findByRole('link', { name: '로그인' })).toHaveAttribute(
      'href',
      '/sign-in?next=%2Fprofile'
    )
  })

  it('next 가 없으면 전환 링크는 그대로', async () => {
    renderShell('sign-in')
    expect(await screen.findByRole('link', { name: '회원가입' })).toHaveAttribute(
      'href',
      '/sign-up'
    )
  })
})
