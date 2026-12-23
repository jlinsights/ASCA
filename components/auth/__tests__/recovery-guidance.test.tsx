import { act, fireEvent, render, screen } from '@testing-library/react'
import { AuthForm } from '../auth-form'
import { MAIL_HELP_OPEN_AFTER_MS } from '../auth-mail-sent'
import { hasHangul } from '../typing-hints'
import { LanguageProvider } from '@/contexts/language-context'
import { createAuthBrowserClient, pinAuthSession } from '@/lib/auth/supabase/browser'
import { setTestLanguage } from '@/lib/i18n/testing'

// 가입자 대부분이 연세가 많은 분들이다 — 막히기 쉬운 순간에 맞춰 쉬운 안내가 그 자리에 보여야 한다.
jest.mock('@/lib/auth/supabase/browser', () => {
  const createAuthBrowserClient = jest.fn()
  // 저장 직전 고정 클라이언트 — 테스트에서는 같은 가짜 Auth 를 돌려준다
  const pinAuthSession = jest.fn(async () => ({
    auth: createAuthBrowserClient().auth,
    error: null,
  }))
  return { createAuthBrowserClient, pinAuthSession }
})
const reset = jest.fn()
beforeEach(() => {
  window.sessionStorage.clear()
  reset.mockReset().mockResolvedValue({ error: null })
  // 고정 클라이언트는 기본으로 공용 가짜 Auth 를 그대로 돌려준다(테스트마다 되돌린다)
  jest
    .mocked(pinAuthSession)
    .mockReset()
    .mockImplementation(
      async () => ({ auth: createAuthBrowserClient().auth, error: null }) as never
    )
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: { resetPasswordForEmail: reset },
  } as never)
})

function show(mode: 'sign-in' | 'forgot' | 'reset') {
  setTestLanguage('ko')
  return render(
    <LanguageProvider>
      <AuthForm mode={mode} />
    </LanguageProvider>
  )
}
function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } })
}

describe('키보드 안내 — 입력하는 순간', () => {
  it('알아본다: 한글 자모·음절이 있으면 참', () => {
    expect(hasHangul('ㅁ34ㅏㅑㅕ')).toBe(true)
    expect(hasHangul('서예2026')).toBe(true)
    expect(hasHangul('brush-2026!')).toBe(false)
  })

  it('가려진 비밀번호 칸에 한글이 들어가면 한/영 키를 알려 준다', () => {
    show('sign-in')
    expect(screen.queryByText(/한\/영 키/)).toBeNull()
    type('비밀번호', 'ㅠㄱㅕ노')
    expect(screen.getByRole('status')).toHaveTextContent('한/영 키를 눌러 영문으로')
    type('비밀번호', 'brush2026')
    expect(screen.queryByText(/한\/영 키/)).toBeNull()
  })

  it('이메일 칸에 한글이 들어가도 알려 준다', () => {
    show('forgot')
    type('이메일', 'ㅁㄱ샏ㅅ@example.test')
    expect(screen.getByRole('status')).toHaveTextContent('한/영 키')
  })

  it('대문자 고정(Caps Lock)이 켜져 있으면 비밀번호 칸 아래에 알린다', () => {
    show('sign-in')
    const password = screen.getByLabelText('비밀번호', { exact: true })
    fireEvent.keyUp(password, { key: 'A', modifierCapsLock: true })
    expect(screen.getByRole('status')).toHaveTextContent('대문자 고정(Caps Lock)이 켜져')
    fireEvent.blur(password)
    expect(screen.queryByText(/Caps Lock/)).toBeNull()
  })
})

describe('비밀번호 찾기 — 메일 보내기 전과 후', () => {
  it('보내기 전에 차례와 "같은 기기에서 여세요"를 먼저 보여 준다', () => {
    show('forgot')
    expect(screen.getByRole('heading', { name: '이렇게 진행됩니다' })).toBeInTheDocument()
    // 같은 기기뿐 아니라 같은 브라우저여야 하는 이유까지 쉬운 말로 알린다
    const sameBrowser = screen.getByText(/같은 인터넷 앱\(브라우저\)에서 눌러 주세요/)
    expect(sameBrowser).toHaveTextContent('메일을 요청한 브라우저만')
  })

  it('3분이 지나도 화면에 있으면 "메일이 안 오나요?"를 스스로 펼친다', async () => {
    jest.useFakeTimers()
    try {
      const { container } = show('forgot')
      type('이메일', 'waiting@example.test')
      await act(async () => {
        fireEvent.submit(container.querySelector('form')!)
      })
      const help = container.querySelector('details')!
      expect(help.open).toBe(false)
      act(() => jest.advanceTimersByTime(MAIL_HELP_OPEN_AFTER_MS - 1000))
      expect(help.open).toBe(false)
      act(() => jest.advanceTimersByTime(1000))
      expect(help.open).toBe(true)
      expect(
        screen.getByText('아직 메일이 오지 않았다면 아래를 차례로 확인해 주세요.')
      ).toBeVisible()
      expect(screen.getByText(/주소를 길게 눌러 복사한 뒤/)).toBeVisible()
    } finally {
      jest.useRealTimers()
    }
  })

  it('다시 보낸 뒤에는 가장 나중에 온 메일을 누르라고 알린다', async () => {
    jest.useFakeTimers()
    try {
      const { container } = show('forgot')
      type('이메일', 'again@example.test')
      await act(async () => {
        fireEvent.submit(container.querySelector('form')!)
      })
      expect(screen.queryByText(/가장 나중에 온 메일/)).toBeNull()
      act(() => jest.advanceTimersByTime(60_000))
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /안내 메일 다시 보내기/, hidden: true }))
      })
      expect(reset).toHaveBeenCalledTimes(2)
      expect(screen.getByText(/가장 나중에 온 메일의 버튼/)).toBeVisible()
    } finally {
      jest.useRealTimers()
    }
  })
})

describe('메일 속 링크가 열리지 않았을 때', () => {
  const navigation = jest.requireMock('next/navigation') as {
    useSearchParams: () => URLSearchParams
  }
  const original = navigation.useSearchParams
  afterEach(() => {
    navigation.useSearchParams = original
  })

  it('비밀번호 찾기로 돌아오면 흔한 이유와 새 링크 받는 법을 보여 준다', () => {
    navigation.useSearchParams = () => new URLSearchParams('error=callback')
    show('forgot')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('메일 속 링크가 열리지 않았습니다')
    expect(alert).toHaveTextContent('새 링크')
    expect(alert).toHaveTextContent('휴대전화 메일 앱')
    expect(alert).toHaveTextContent('1시간')
    // 요청 양식은 그대로 있어 바로 다시 받을 수 있다
    expect(screen.getByRole('button', { name: '비밀번호 재설정 메일 보내기' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '이렇게 진행됩니다' })).toBeNull()
  })

  it('새 비밀번호 화면이 링크 없이 열리면 입력하기 전에 새 링크로 이끈다', async () => {
    jest.mocked(createAuthBrowserClient).mockReturnValue({
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        getUser: async () => ({
          data: { user: null },
          error: { name: 'AuthSessionMissingError', message: 'Auth session missing!' },
        }),
      },
    } as never)
    show('reset')
    expect(await screen.findByRole('alert')).toHaveTextContent('메일 속 링크가 열리지 않았습니다')
    expect(screen.queryByLabelText('새 비밀번호', { exact: true })).toBeNull()
    // 성공 안내와 실패 안내가 함께 보이지 않는다
    expect(screen.queryByText(/메일 확인이 끝났습니다/)).toBeNull()
    expect(screen.getByRole('link', { name: '새 링크 받기' })).toHaveAttribute(
      'href',
      '/forgot-password'
    )
  })

  it('세션을 확인하지 못한 연결 오류면 양식을 열지 않고 다시 확인하게 한다', async () => {
    const getUser = jest.fn().mockRejectedValue(new Error('network'))
    jest.mocked(createAuthBrowserClient).mockReturnValue({
      auth: { getUser, getSession: async () => ({ data: { session: null }, error: null }) },
    } as never)
    show('reset')
    expect(await screen.findByRole('alert')).toHaveTextContent('비밀번호는 바뀌지 않았습니다')
    expect(screen.queryByLabelText('새 비밀번호', { exact: true })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '다시 확인' }))
    await act(async () => {})
    expect(getUser).toHaveBeenCalledTimes(2)
  })
})

describe('새 비밀번호 화면 — 메일 확인 세션만 받는다', () => {
  const nowSeconds = () => Math.floor(Date.now() / 1000)
  function session(methods: { method: string; timestamp: number }[], updateUser = jest.fn()) {
    jest.mocked(createAuthBrowserClient).mockReturnValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: 'member', email: 'member@example.test' } },
          error: null,
        }),
        getSession: async () => ({
          data: { session: { access_token: 'test-token' } },
          error: null,
        }),
        mfa: {
          getAuthenticatorAssuranceLevel: async () => ({
            data: {
              currentLevel: 'aal1',
              nextLevel: 'aal1',
              currentAuthenticationMethods: methods,
            },
            error: null,
          }),
        },
        updateUser,
      },
    } as never)
    return updateUser
  }

  it('확인하는 동안에는 양식도 성공·실패 안내도 보이지 않는다', () => {
    jest.mocked(createAuthBrowserClient).mockReturnValue({
      auth: { getUser: () => new Promise(() => {}) },
    } as never)
    show('reset')
    expect(screen.getByRole('status')).toHaveTextContent('메일 확인 상태를 살피고 있습니다')
    expect(screen.queryByLabelText('새 비밀번호', { exact: true })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/메일 확인이 끝났습니다/)).toBeNull()
  })

  it('메일 링크로 들어온 세션이면 바꿀 계정을 보여 주고 양식을 연다', async () => {
    session([{ method: 'recovery', timestamp: nowSeconds() }])
    show('reset')
    expect(await screen.findByLabelText('새 비밀번호', { exact: true })).toBeInTheDocument()
    expect(screen.getByText(/메일 확인이 끝났습니다/)).toBeInTheDocument()
    expect(screen.getByText('member@example.test')).toBeInTheDocument()
  })

  it('메일 인증번호로 들어온 세션(otp)도 받는다', async () => {
    session([{ method: 'otp', timestamp: nowSeconds() }])
    show('reset')
    expect(await screen.findByLabelText('새 비밀번호', { exact: true })).toBeInTheDocument()
  })

  it('일반 로그인 상태로 열면 양식을 열지 않고 지금 계정과 메일 받기를 보여 준다', async () => {
    const updateUser = session([{ method: 'password', timestamp: nowSeconds() }])
    show('reset')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('비밀번호 찾기 메일로만 열 수 있습니다')
    expect(alert).toHaveTextContent('member@example.test')
    expect(screen.queryByLabelText('새 비밀번호', { exact: true })).toBeNull()
    expect(screen.getByRole('link', { name: '새 링크 받기' })).toHaveAttribute(
      'href',
      '/forgot-password'
    )
    expect(screen.getByRole('link', { name: '내 작가 공간으로 돌아가기' })).toHaveAttribute(
      'href',
      '/profile'
    )
    expect(updateUser).not.toHaveBeenCalled()
  })

  it('메일 확인이 1시간을 넘긴 세션은 받지 않는다', async () => {
    session([{ method: 'recovery', timestamp: nowSeconds() - 2 * 3600 }])
    show('reset')
    expect(await screen.findByRole('alert')).toHaveTextContent('비밀번호 찾기 메일로만')
    expect(screen.queryByLabelText('새 비밀번호', { exact: true })).toBeNull()
  })

  it('저장 직전에 다시 확인해 그사이 바뀐 세션이면 저장하지 않는다', async () => {
    let methods = [{ method: 'recovery', timestamp: nowSeconds() }]
    const updateUser = jest.fn()
    jest.mocked(createAuthBrowserClient).mockReturnValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: 'member', email: 'member@example.test' } },
          error: null,
        }),
        getSession: async () => ({
          data: { session: { access_token: 'test-token' } },
          error: null,
        }),
        mfa: {
          getAuthenticatorAssuranceLevel: async () => ({
            data: {
              currentLevel: 'aal1',
              nextLevel: 'aal1',
              currentAuthenticationMethods: methods,
            },
            error: null,
          }),
        },
        updateUser,
      },
    } as never)
    show('reset')
    await screen.findByLabelText('새 비밀번호', { exact: true })
    type('새 비밀번호', 'brush-and-ink')
    type('새 비밀번호 다시 입력', 'brush-and-ink')
    methods = [{ method: 'password', timestamp: nowSeconds() }]
    fireEvent.click(screen.getByRole('button', { name: '새 비밀번호 저장' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('비밀번호 찾기 메일로만')
    expect(updateUser).not.toHaveBeenCalled()
  })

  it('다른 탭에서 다른 계정의 복구를 마쳤으면 보인 계정과 달라 저장하지 않고 입력을 비운다', async () => {
    let user = { id: 'member-a', email: 'a@example.test' }
    const updateUser = jest.fn()
    jest.mocked(createAuthBrowserClient).mockReturnValue({
      auth: {
        getUser: async () => ({ data: { user }, error: null }),
        getSession: async () => ({
          data: { session: { access_token: 'test-token' } },
          error: null,
        }),
        mfa: {
          getAuthenticatorAssuranceLevel: async () => ({
            data: {
              currentLevel: 'aal1',
              nextLevel: 'aal1',
              currentAuthenticationMethods: [{ method: 'recovery', timestamp: nowSeconds() }],
            },
            error: null,
          }),
        },
        updateUser,
      },
    } as never)
    show('reset')
    await screen.findByText('a@example.test')
    type('새 비밀번호', 'brush-and-ink')
    type('새 비밀번호 다시 입력', 'brush-and-ink')
    user = { id: 'member-b', email: 'b@example.test' }
    fireEvent.click(screen.getByRole('button', { name: '새 비밀번호 저장' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('저장할 계정이 바뀌었습니다')
    expect(updateUser).not.toHaveBeenCalled()
    expect(screen.getByText('b@example.test')).toBeInTheDocument()
    expect(screen.queryByText('a@example.test')).toBeNull()
    expect(screen.getByLabelText('새 비밀번호', { exact: true })).toHaveValue('')
  })
})

describe('새 비밀번호 저장 — 확인한 토큰 하나로만 저장한다', () => {
  const nowSeconds = () => Math.floor(Date.now() / 1000)
  function fakeAuth(user: { id: string; email: string }, updateUser = jest.fn()) {
    return {
      getUser: async () => ({ data: { user }, error: null }),
      getSession: async () => ({
        data: { session: { access_token: `token-${user.id}` } },
        error: null,
      }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: {
            currentLevel: 'aal1',
            nextLevel: 'aal1',
            currentAuthenticationMethods: [{ method: 'recovery', timestamp: nowSeconds() }],
          },
          error: null,
        }),
      },
      updateUser,
    }
  }
  const a = { id: 'member-a', email: 'a@example.test' }

  it('저장은 공용 세션이 아니라 고정한 토큰의 클라이언트로 보낸다', async () => {
    const shared = fakeAuth(a)
    const pinnedUpdate = jest.fn().mockResolvedValue({ data: { user: a }, error: null })
    const pinned = fakeAuth(a, pinnedUpdate)
    jest.mocked(createAuthBrowserClient).mockReturnValue({ auth: shared } as never)
    jest.mocked(pinAuthSession).mockResolvedValue({ auth: pinned, error: null } as never)
    show('reset')
    await screen.findByText('a@example.test')
    type('새 비밀번호', 'brush-and-ink')
    type('새 비밀번호 다시 입력', 'brush-and-ink')
    fireEvent.click(screen.getByRole('button', { name: '새 비밀번호 저장' }))
    expect(
      await screen.findByRole('heading', { name: '새 비밀번호가 저장되었습니다.' })
    ).toBeInTheDocument()
    expect(pinAuthSession).toHaveBeenCalledWith('token-member-a')
    expect(pinnedUpdate).toHaveBeenCalledWith({ password: 'brush-and-ink' })
    expect(shared.updateUser).not.toHaveBeenCalled()
  })

  it('저장 응답의 계정이 보인 계정과 다르면 저장 완료로 보이지 않는다', async () => {
    const pinnedUpdate = jest
      .fn()
      .mockResolvedValue({ data: { user: { id: 'member-b' } }, error: null })
    jest.mocked(createAuthBrowserClient).mockReturnValue({ auth: fakeAuth(a) } as never)
    jest.mocked(pinAuthSession).mockResolvedValue({
      auth: fakeAuth(a, pinnedUpdate),
      error: null,
    } as never)
    show('reset')
    await screen.findByText('a@example.test')
    type('새 비밀번호', 'brush-and-ink')
    type('새 비밀번호 다시 입력', 'brush-and-ink')
    fireEvent.click(screen.getByRole('button', { name: '새 비밀번호 저장' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '새 비밀번호가 저장되었습니다.' })).toBeNull()
  })

  it('저장 직전 확인이 연결 오류로 실패한 뒤 다른 계정으로 바뀌어 다시 확인하면 입력이 비어 있다', async () => {
    let user = a
    const auth = fakeAuth(a)
    auth.getUser = async () => ({ data: { user }, error: null })
    jest.mocked(createAuthBrowserClient).mockReturnValue({ auth } as never)
    // 화면을 열 때는 고정되고, 저장 직전 고정은 연결 오류로 실패한다
    jest
      .mocked(pinAuthSession)
      .mockResolvedValueOnce({ auth, error: null } as never)
      .mockRejectedValueOnce(new Error('network'))
    show('reset')
    await screen.findByText('a@example.test')
    type('새 비밀번호', 'brush-and-ink')
    type('새 비밀번호 다시 입력', 'brush-and-ink')
    fireEvent.click(screen.getByRole('button', { name: '새 비밀번호 저장' }))
    const retry = await screen.findByRole('button', { name: '다시 확인' })
    user = { id: 'member-b', email: 'b@example.test' }
    fireEvent.click(retry)
    expect(await screen.findByText('b@example.test')).toBeInTheDocument()
    expect(screen.getByLabelText('새 비밀번호', { exact: true })).toHaveValue('')
    expect(screen.getByLabelText('새 비밀번호 다시 입력', { exact: true })).toHaveValue('')
  })

  it('저장 직전 토큰을 고정하지 못하면 조용히 끝내지 않고 연결 오류로 다시 확인하게 한다', async () => {
    const shared = fakeAuth(a)
    jest.mocked(createAuthBrowserClient).mockReturnValue({ auth: shared } as never)
    jest
      .mocked(pinAuthSession)
      .mockResolvedValueOnce({ auth: shared, error: null } as never)
      .mockResolvedValueOnce({ auth: shared, error: { message: 'network' } } as never)
    show('reset')
    await screen.findByText('a@example.test')
    type('새 비밀번호', 'brush-and-ink')
    type('새 비밀번호 다시 입력', 'brush-and-ink')
    fireEvent.click(screen.getByRole('button', { name: '새 비밀번호 저장' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('비밀번호는 바뀌지 않았습니다')
    expect(screen.getByRole('button', { name: '다시 확인' })).toBeInTheDocument()
    expect(shared.updateUser).not.toHaveBeenCalled()
  })
})
