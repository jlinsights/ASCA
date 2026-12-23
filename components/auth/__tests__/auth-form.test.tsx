import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthForm } from '../auth-form'
import { LanguageProvider } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { nativeAuthTranslations } from '@/lib/i18n/translations/native-auth'
import { setTestLanguage } from '@/lib/i18n/testing'

jest.mock('@/lib/auth/supabase/browser', () => {
  const createAuthBrowserClient = jest.fn()
  // 저장 직전 고정 클라이언트 — 테스트에서는 같은 가짜 Auth 를 돌려준다
  const pinAuthSession = jest.fn(async () => ({
    auth: createAuthBrowserClient().auth,
    error: null,
  }))
  return { createAuthBrowserClient, pinAuthSession }
})
const signup = jest.fn()
const reset = jest.fn()
const signin = jest.fn()
beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  signup.mockReset().mockResolvedValue({ data: { session: null }, error: null })
  reset.mockReset().mockResolvedValue({ error: null })
  signin.mockReset().mockResolvedValue({ error: { code: 'invalid_credentials' } })
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: { signUp: signup, resetPasswordForEmail: reset, signInWithPassword: signin },
  } as any)
})

function show(mode: 'sign-in' | 'sign-up' | 'forgot' | 'reset', language = 'ko') {
  setTestLanguage(language)
  return render(
    <LanguageProvider>
      <AuthForm mode={mode} />
    </LanguageProvider>
  )
}
function recoveredNow() {
  return [{ method: 'recovery', timestamp: Math.floor(Date.now() / 1000) }]
}
function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

it('sends only user-editable signup metadata, with explicit consent and a local callback', async () => {
  const { container } = show('sign-up')
  type('이름', '홍길동')
  type('이메일', 'artist@example.test')
  type('비밀번호', 'a-secure-passphrase')
  type('비밀번호 확인', 'a-secure-passphrase')
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(() => expect(signup).toHaveBeenCalled())
  const input = signup.mock.calls[0][0]
  expect(input.options.data).toEqual({
    full_name: '홍길동',
    locale: 'ko',
    terms_version: '2026-11-01',
  })
  expect(new URL(input.options.emailRedirectTo).pathname).toBe('/auth/callback')
  expect(input.options.data).not.toHaveProperty('role')
  expect(await screen.findByRole('status')).toHaveTextContent('메일')
})

it('does not submit mismatched passwords or absent consent', async () => {
  const { container } = show('sign-up')
  type('이름', '가상 회원')
  type('이메일', 'member@example.test')
  type('비밀번호', 'a-secure-passphrase')
  type('비밀번호 확인', 'different-passphrase')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('일치')
  type('비밀번호 확인', 'a-secure-passphrase')
  fireEvent.submit(container.querySelector('form')!)
  expect(signup).not.toHaveBeenCalled()
})

it('uses a recovery callback and a neutral account-existence message', async () => {
  const { container } = show('forgot')
  type('이메일', 'artist@example.test')
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(() => expect(reset).toHaveBeenCalled())
  const callback = new URL(reset.mock.calls[0][1].redirectTo)
  expect(callback.searchParams.get('next')).toBe('/reset-password')
  expect(await screen.findByRole('status')).toHaveTextContent('계정이면')
})

it('shows a translated credential error rather than exposing the provider response', async () => {
  const { container } = show('sign-in', 'en')
  await screen.findByLabelText('Email')
  type('Email', 'artist@example.test')
  type('Password', 'wrong-password')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('Passwords from our previous website')
})

it('maintains the same native auth keys across all four languages', () => {
  const keys = Object.keys(nativeAuthTranslations.ko!).sort()
  for (const language of ['en', 'ja', 'zh'])
    expect(Object.keys(nativeAuthTranslations[language]!).sort()).toEqual(keys)
})

it('requires registered MFA before changing a recovered account password', async () => {
  const updateUser = jest.fn()
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'recovered-user', email: 'recovered@example.test' } },
        error: null,
      }),
      getSession: async () => ({ data: { session: { access_token: 'test-token' } }, error: null }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: {
            currentLevel: 'aal1',
            nextLevel: 'aal2',
            currentAuthenticationMethods: recoveredNow(),
          },
          error: null,
        }),
      },
      updateUser,
    },
  } as any)
  const { container } = show('reset')
  await screen.findByLabelText('새 비밀번호', { exact: true })
  type('새 비밀번호', 'a-secure-passphrase')
  type('새 비밀번호 다시 입력', 'a-secure-passphrase')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('link', { name: /먼저 2단계/ })).toHaveAttribute(
    'href',
    '/auth/mfa?next=/reset-password'
  )
  // 작은 링크만 보이면 저장된 줄 안다 — 저장되지 않았다고 경고로 알린다
  expect(screen.getByRole('alert')).toHaveTextContent('아직 바뀌지 않았습니다')
  expect(updateUser).not.toHaveBeenCalled()
})

it('guides the new password entry and confirms the save on the same screen', async () => {
  const updateUser = jest
    .fn()
    .mockResolvedValue({ data: { user: { id: 'recovered-user' } }, error: null })
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'recovered-user', email: 'recovered@example.test' } },
        error: null,
      }),
      getSession: async () => ({ data: { session: { access_token: 'test-token' } }, error: null }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: {
            currentLevel: 'aal1',
            nextLevel: 'aal1',
            currentAuthenticationMethods: recoveredNow(),
          },
          error: null,
        }),
      },
      updateUser,
    },
  } as any)
  const { container } = show('reset')
  await screen.findByLabelText('새 비밀번호', { exact: true })
  expect(screen.getByText('새 비밀번호를 8자 이상으로 입력하세요.')).toBeInTheDocument()
  expect(screen.getByText('‘새 비밀번호 저장’ 버튼을 누르세요.')).toBeInTheDocument()
  type('새 비밀번호', 'a-secure-passphrase')
  type('새 비밀번호 다시 입력', 'a-secure-passphrase')
  fireEvent.submit(container.querySelector('form')!)
  const savedName = '새 비밀번호가 저장되었습니다.'
  const title = await screen.findByRole('heading', { name: savedName })
  expect(updateUser).toHaveBeenCalledWith({ password: 'a-secure-passphrase' })
  await waitFor(() => expect(title).toHaveFocus())
  expect(screen.getByRole('status')).toHaveTextContent('다음 로그인부터')
  expect(screen.getByRole('link', { name: '내 작가 공간으로 가기' })).toHaveAttribute(
    'href',
    '/profile?password=updated'
  )
})

it('accepts an 8-character new password and rejects a 7-character one', async () => {
  const updateUser = jest
    .fn()
    .mockResolvedValue({ data: { user: { id: 'recovered-user' } }, error: null })
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'recovered-user', email: 'recovered@example.test' } },
        error: null,
      }),
      getSession: async () => ({ data: { session: { access_token: 'test-token' } }, error: null }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: {
            currentLevel: 'aal1',
            nextLevel: 'aal1',
            currentAuthenticationMethods: recoveredNow(),
          },
          error: null,
        }),
      },
      updateUser,
    },
  } as any)
  const { container } = show('reset')
  await screen.findByLabelText('새 비밀번호', { exact: true })
  type('새 비밀번호', 'brush07')
  type('새 비밀번호 다시 입력', 'brush07')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('8자 이상')
  expect(updateUser).not.toHaveBeenCalled()

  type('새 비밀번호', 'brush078')
  type('새 비밀번호 다시 입력', 'brush078')
  fireEvent.submit(container.querySelector('form')!)
  await screen.findByRole('heading', { name: '새 비밀번호가 저장되었습니다.' })
  expect(updateUser).toHaveBeenCalledWith({ password: 'brush078' })
})

it('hands the entered email to recovery without putting it in the URL', async () => {
  // 주소에 이메일을 실으면 페이지 주소를 수집하는 분석 태그(GA4·Meta)로 새어 나간다
  const first = show('sign-in')
  type('이메일', 'returning@example.test')
  expect(screen.getByRole('link', { name: '계정 만들기 →' })).toHaveAttribute('href', '/sign-up')
  const recovery = screen.getByRole('link', { name: '비밀번호 새로 만들기 →' })
  expect(recovery).toHaveAttribute('href', '/forgot-password')
  fireEvent.click(recovery)
  first.unmount()

  show('forgot')
  expect(await screen.findByLabelText('이메일')).toHaveValue('returning@example.test')
})

it('offers labelled password visibility', () => {
  show('sign-in')
  const password = screen.getByLabelText('비밀번호', { exact: true })
  expect(password).toHaveAttribute('type', 'password')
  fireEvent.click(screen.getByRole('button', { name: '보기 — 비밀번호' }))
  expect(password).toHaveAttribute('type', 'text')
  expect(screen.getByRole('button', { name: '숨기기 — 비밀번호' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
})

it('replaces the request form with an address, mail steps and a resend cooldown', async () => {
  const { container } = show('forgot')
  type('이메일', 'returning@example.test')
  fireEvent.submit(container.querySelector('form')!)
  const title = await screen.findByRole('heading', { name: '안내 메일을 확인해 주세요' })
  expect(title).toHaveFocus()
  expect(container.querySelector('form')).toBeNull()
  expect(screen.getByText('returning@example.test')).toBeVisible()
  expect(screen.getByText(/링크는 1시간/)).toBeVisible()
  expect(screen.getByText(/네이버:/)).toBeInTheDocument()
  expect(screen.getByText(/다음:/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /안내 메일 다시 보내기/, hidden: true })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: '이메일 주소 바꾸기' }))
  expect(screen.getByLabelText('이메일')).toHaveValue('returning@example.test')
})

it('guides an obfuscated existing signup to recovery without treating it as a failed signup', async () => {
  signup.mockResolvedValue({ data: { user: { identities: [] } }, error: null })
  const { container } = show('sign-up')
  type('이름', '가상 회원')
  type('이메일', 'existing@example.test')
  type('비밀번호', 'a-secure-passphrase')
  type('비밀번호 확인', 'a-secure-passphrase')
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('status')).toHaveTextContent('이미 계정이 있는 이메일이라면')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('keeps typed values when the email service fails', async () => {
  reset.mockResolvedValue({
    error: { code: 'unexpected_failure', message: 'private provider output' },
  })
  const { container } = show('forgot')
  type('이메일', 'retry@example.test')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('1~2분')
  expect(screen.getByLabelText('이메일')).toHaveValue('retry@example.test')
  expect(screen.queryByText(/private provider output/)).toBeNull()
})

it('keeps the requested address unchanged while waiting for the mail service', async () => {
  let finish!: (value: { error: null }) => void
  reset.mockImplementation(
    () =>
      new Promise(resolve => {
        finish = resolve
      })
  )
  const user = userEvent.setup()
  const { container } = show('forgot')
  type('이메일', 'requested@example.test')
  fireEvent.submit(container.querySelector('form')!)
  const input = screen.getByLabelText('이메일')
  expect(input).toHaveAttribute('readonly')
  await user.type(input, 'changed@example.test')
  expect(input).toHaveValue('requested@example.test')
  await act(async () => finish({ error: null }))
  expect(await screen.findByText('requested@example.test')).toBeVisible()
  expect(reset.mock.calls[0][0]).toBe('requested@example.test')
})

it('does not send a second request until the full cooldown elapses', async () => {
  jest.useFakeTimers()
  try {
    const { container } = show('forgot')
    type('이메일', 'cooldown@example.test')
    await act(async () => {
      fireEvent.submit(container.querySelector('form')!)
    })
    const again = screen.getByRole('button', { name: /안내 메일 다시 보내기/, hidden: true })
    fireEvent.click(again)
    expect(reset).toHaveBeenCalledTimes(1)
    act(() => jest.advanceTimersByTime(60_000))
    expect(again).not.toBeDisabled()
    await act(async () => {
      fireEvent.click(again)
    })
    expect(reset).toHaveBeenCalledTimes(2)
  } finally {
    jest.useRealTimers()
  }
})

describe('돌아올 주소(next) — 작가 페이지에서 온 방문자', () => {
  const navigation = jest.requireMock('next/navigation') as {
    useSearchParams: () => URLSearchParams
  }
  const original = navigation.useSearchParams
  beforeEach(() => {
    navigation.useSearchParams = () => new URLSearchParams('next=/artists/jeongam')
  })
  afterEach(() => {
    navigation.useSearchParams = original
  })

  it('가입 확인 메일이 이 작가 페이지로 돌아오게 한다', async () => {
    const { container } = show('sign-up')
    type('이름', '홍길동')
    type('이메일', 'artist@example.test')
    type('비밀번호', 'a-secure-passphrase')
    type('비밀번호 확인', 'a-secure-passphrase')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.submit(container.querySelector('form')!)
    await waitFor(() => expect(signup).toHaveBeenCalled())
    const callback = new URL(signup.mock.calls[0][0].options.emailRedirectTo)
    expect(callback.pathname).toBe('/auth/callback')
    expect(callback.searchParams.get('next')).toBe('/artists/jeongam')
  })

  it('로그인 화면의 가입 링크도 돌아올 주소를 넘긴다', () => {
    show('sign-in')
    expect(screen.getByRole('link', { name: /계정 만들기/ })).toHaveAttribute(
      'href',
      '/sign-up?next=%2Fartists%2Fjeongam'
    )
  })
})

it('puts the sign-in fields and button before the returning-member notice', () => {
  show('sign-in')
  const email = screen.getByLabelText('이메일')
  const button = screen.getByRole('button', { name: '로그인' })
  const notice = screen.getByText('예전 홈페이지에서 쓰시던 비밀번호는 옮겨지지 않았습니다.')
  const follows = (a: Node, b: Node) =>
    Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  expect(follows(email, button)).toBe(true)
  expect(follows(button, notice)).toBe(true)
  // 계정 만들기와 비밀번호 새로 만들기는 따로 고를 수 있다
  expect(screen.getByRole('link', { name: '계정 만들기 →' })).toHaveAttribute('href', '/sign-up')
  expect(screen.getByRole('link', { name: '비밀번호 새로 만들기 →' })).toHaveAttribute(
    'href',
    '/forgot-password'
  )
})
