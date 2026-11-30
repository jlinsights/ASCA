import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AuthForm } from '../auth-form'
import { LanguageProvider } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { setTestLanguage } from '@/lib/i18n/testing'

// 가입은 브라우저가 Supabase Auth 를 직접 부른다 — Supabase CAPTCHA 가 켜지면 토큰 없는 요청은 거절된다.
// 사이트 키가 있을 때 토큰을 받기 전에는 보내지 않고, 받은 토큰을 실어 보내고, 한 번 쓰면 위젯을 되돌린다.
jest.mock('@/lib/auth/supabase/browser', () => ({ createAuthBrowserClient: jest.fn() }))

const signup = jest.fn()
const signin = jest.fn()
const recover = jest.fn()
const widgetReset = jest.fn()
let solve: (token: string) => void = () => {}

beforeEach(() => {
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = '1x00000000000000000000AA'
  signup.mockReset().mockResolvedValue({ data: { user: { identities: [{}] } }, error: null })
  signin.mockReset().mockResolvedValue({ error: { code: 'invalid_credentials' } })
  recover.mockReset().mockResolvedValue({ error: null })
  widgetReset.mockReset()
  window.turnstile = {
    render: jest.fn((_el, options) => {
      solve = options.callback
      return 'widget-1'
    }),
    reset: widgetReset,
    remove: jest.fn(),
  }
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: { signUp: signup, signInWithPassword: signin, resetPasswordForEmail: recover },
  } as never)
})

afterEach(() => {
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  delete window.turnstile
})

function show(mode: 'sign-in' | 'sign-up' | 'forgot' | 'reset') {
  setTestLanguage('ko')
  return render(
    <LanguageProvider>
      <AuthForm mode={mode} />
    </LanguageProvider>
  )
}
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

it('does not sign in before the check, then sends the token once and resets the widget', async () => {
  const { container } = show('sign-in')
  await waitFor(() => expect(window.turnstile!.render).toHaveBeenCalled())
  type('이메일', 'member@example.test')
  type('비밀번호', 'a-secure-passphrase')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('자동 가입 방지 확인')
  expect(signin).not.toHaveBeenCalled()

  act(() => solve('token-1'))
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(() => expect(signin).toHaveBeenCalledTimes(1))
  expect(signin.mock.calls[0][0]).toEqual({
    email: 'member@example.test',
    password: 'a-secure-passphrase',
    options: { captchaToken: 'token-1' },
  })
  await waitFor(() => expect(widgetReset).toHaveBeenCalledWith('widget-1'))
})

it('puts the token in the sign-up and recovery options', async () => {
  const { container } = show('sign-up')
  await waitFor(() => expect(window.turnstile!.render).toHaveBeenCalled())
  act(() => solve('token-2'))
  type('이름', '가상 회원')
  type('이메일', 'member@example.test')
  type('비밀번호', 'a-secure-passphrase')
  type('비밀번호 확인', 'a-secure-passphrase')
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(() => expect(signup).toHaveBeenCalled())
  expect(signup.mock.calls[0][0].options.captchaToken).toBe('token-2')
})

it('sends the token with password recovery', async () => {
  const { container } = show('forgot')
  await waitFor(() => expect(window.turnstile!.render).toHaveBeenCalled())
  act(() => solve('token-3'))
  type('이메일', 'member@example.test')
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(() => expect(recover).toHaveBeenCalled())
  expect(recover.mock.calls[0][1].captchaToken).toBe('token-3')
})

it('explains a rejected check instead of a generic outage', async () => {
  signin.mockResolvedValue({ error: { code: 'captcha_failed' } })
  const { container } = show('sign-in')
  await waitFor(() => expect(window.turnstile!.render).toHaveBeenCalled())
  act(() => solve('stale-token'))
  type('이메일', 'member@example.test')
  type('비밀번호', 'a-secure-passphrase')
  fireEvent.submit(container.querySelector('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('자동 가입 방지 확인')
})

it('leaves the new-password step and an unset site key without a widget', async () => {
  show('reset')
  expect(screen.queryByTestId('turnstile')).toBeNull()
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  show('sign-in')
  expect(screen.queryByTestId('turnstile')).toBeNull()
})
