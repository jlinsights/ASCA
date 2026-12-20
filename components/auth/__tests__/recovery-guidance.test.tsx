import { act, fireEvent, render, screen } from '@testing-library/react'
import { AuthForm } from '../auth-form'
import { MAIL_HELP_OPEN_AFTER_MS } from '../auth-mail-sent'
import { hasHangul } from '../typing-hints'
import { LanguageProvider } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { setTestLanguage } from '@/lib/i18n/testing'

// 가입자 대부분이 연세가 많은 분들이다 — 막히기 쉬운 순간에 맞춰 쉬운 안내가 그 자리에 보여야 한다.
jest.mock('@/lib/auth/supabase/browser', () => ({ createAuthBrowserClient: jest.fn() }))
const reset = jest.fn()
beforeEach(() => {
  window.sessionStorage.clear()
  reset.mockReset().mockResolvedValue({ error: null })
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
    expect(screen.getByText(/지금 이 화면을 연 기기에서 눌러 주세요/)).toBeInTheDocument()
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
        getUser: async () => ({
          data: { user: null },
          error: { name: 'AuthSessionMissingError', message: 'Auth session missing!' },
        }),
      },
    } as never)
    show('reset')
    expect(await screen.findByRole('alert')).toHaveTextContent('메일 속 링크가 열리지 않았습니다')
    expect(screen.queryByLabelText('새 비밀번호', { exact: true })).toBeNull()
    expect(screen.getByRole('link', { name: '새 링크 받기' })).toHaveAttribute(
      'href',
      '/forgot-password'
    )
  })

  it('세션을 확인하지 못한 연결 오류면 입력 양식을 그대로 둔다', async () => {
    const getUser = jest.fn().mockRejectedValue(new Error('network'))
    jest.mocked(createAuthBrowserClient).mockReturnValue({ auth: { getUser } } as never)
    show('reset')
    await act(async () => {})
    expect(getUser).toHaveBeenCalled()
    expect(screen.getByLabelText('새 비밀번호', { exact: true })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
