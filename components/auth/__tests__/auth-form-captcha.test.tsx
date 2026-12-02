import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AuthForm } from '../auth-form'
import { Turnstile, TURNSTILE_LOAD_WAIT_MS } from '../turnstile'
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
  // 앞 테스트에서 성공적으로 받은 스크립트 태그가 남으면 다음 테스트가 옛 태그를 집는다
  document.head
    .querySelectorAll('script[src*="challenges.cloudflare.com"]')
    .forEach(s => s.remove())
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

it('offers a retry when the Turnstile script fails to load, then renders the widget', async () => {
  const api = window.turnstile!
  delete window.turnstile
  show('sign-in')
  const script = () =>
    document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]')
  await waitFor(() => expect(script()).not.toBeNull())
  act(() => {
    script()!.dispatchEvent(new Event('error'))
  })
  expect(await screen.findByRole('alert')).toHaveTextContent('보안 확인을 불러오지 못했습니다')
  expect(script()).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: '다시 불러오기' }))
  await waitFor(() => expect(script()).not.toBeNull())
  act(() => {
    window.turnstile = api
    script()!.dispatchEvent(new Event('load'))
  })
  await waitFor(() => expect(api.render).toHaveBeenCalled())
  expect(screen.queryByText('보안 확인을 불러오지 못했습니다.', { exact: false })).toBeNull()
})

it('lets a retry fetch the script again when it loads without the Turnstile API', async () => {
  const api = window.turnstile!
  delete window.turnstile
  show('sign-in')
  const script = () =>
    document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]')
  await waitFor(() => expect(script()).not.toBeNull())
  act(() => {
    script()!.dispatchEvent(new Event('load'))
  })
  expect(await screen.findByRole('alert')).toHaveTextContent('보안 확인을 불러오지 못했습니다')
  expect(script()).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: '다시 불러오기' }))
  await waitFor(() => expect(script()).not.toBeNull())
  act(() => {
    window.turnstile = api
    script()!.dispatchEvent(new Event('load'))
  })
  await waitFor(() => expect(api.render).toHaveBeenCalled())
})

it('drops the token when the widget is removed or rebuilt', async () => {
  const onToken = jest.fn()
  const copy = { loadFailed: 'x', retry: 'y' }
  const { rerender, unmount } = render(
    <Turnstile siteKey='key' language='ko' copy={copy} onToken={onToken} />
  )
  await waitFor(() => expect(window.turnstile!.render).toHaveBeenCalledTimes(1))
  act(() => solve('token-ko'))
  expect(onToken).toHaveBeenLastCalledWith('token-ko')

  rerender(<Turnstile siteKey='key' language='en' copy={copy} onToken={onToken} />)
  expect(onToken).toHaveBeenLastCalledWith(null)
  await waitFor(() => expect(window.turnstile!.render).toHaveBeenCalledTimes(2))

  act(() => solve('token-en'))
  unmount()
  expect(onToken).toHaveBeenLastCalledWith(null)
})

// Turnstile 스크립트(Cloudflare, 모바일에서 2MB 남짓)가 첫 화면 그리기와 겹치지 않게 페이지 로드가 끝난 뒤 받는다.
it('waits for the page load before fetching the Turnstile script', async () => {
  const api = window.turnstile!
  delete window.turnstile
  const readyState = jest.spyOn(document, 'readyState', 'get').mockReturnValue('interactive')
  try {
    show('sign-in')
    const script = () =>
      document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]')
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50))
    })
    expect(script()).toBeNull()

    readyState.mockReturnValue('complete')
    act(() => {
      window.dispatchEvent(new Event('load'))
    })
    await waitFor(() => expect(script()).not.toBeNull())
    act(() => {
      window.turnstile = api
      script()!.dispatchEvent(new Event('load'))
    })
    await waitFor(() => expect(api.render).toHaveBeenCalled())
  } finally {
    readyState.mockRestore()
  }
})

// 사진 등 다른 리소스가 멈춰 load 가 오지 않아도 CAPTCHA 는 정해진 시간 뒤 받기 시작한다 — 안 그러면 토큰 없이 인증이 막힌다.
it('starts fetching Turnstile after a timeout even if the page load never fires', async () => {
  delete window.turnstile
  const readyState = jest.spyOn(document, 'readyState', 'get').mockReturnValue('interactive')
  jest.useFakeTimers()
  try {
    show('sign-in')
    const script = () =>
      document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]')
    act(() => {
      jest.advanceTimersByTime(TURNSTILE_LOAD_WAIT_MS - 1)
    })
    expect(script()).toBeNull()
    act(() => {
      jest.advanceTimersByTime(1)
    })
    act(() => {
      jest.runOnlyPendingTimers()
    })
    expect(script()).not.toBeNull()
  } finally {
    jest.useRealTimers()
    readyState.mockRestore()
  }
})
