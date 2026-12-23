import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AuthForm } from '../auth-form'
import { RecoveryCodeEntry } from '../recovery-code'
import { LanguageProvider } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { setTestLanguage } from '@/lib/i18n/testing'

jest.mock('@/lib/auth/supabase/browser', () => ({ createAuthBrowserClient: jest.fn() }))
const verifyOtp = jest.fn()
const resetPasswordForEmail = jest.fn()
const assign = jest.fn()
const original = window.location

beforeAll(() => {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...original, assign, origin: 'http://localhost' },
  })
})
afterAll(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original })
})
beforeEach(() => {
  delete process.env.NEXT_PUBLIC_AUTH_RECOVERY_CODE
  window.sessionStorage.clear()
  verifyOtp.mockReset().mockResolvedValue({ data: {}, error: null })
  resetPasswordForEmail.mockReset().mockResolvedValue({ error: null })
  assign.mockReset()
  jest.mocked(createAuthBrowserClient).mockReturnValue({
    auth: { verifyOtp, resetPasswordForEmail },
  } as never)
  setTestLanguage('ko')
})

function entry() {
  return render(
    <LanguageProvider>
      <RecoveryCodeEntry email='member@example.test' />
    </LanguageProvider>
  )
}
function enter(value: string) {
  fireEvent.change(screen.getByLabelText('메일의 6자리 인증번호'), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '인증번호 확인' }))
}

async function reachMailSent() {
  render(
    <LanguageProvider>
      <AuthForm mode='forgot' />
    </LanguageProvider>
  )
  fireEvent.change(screen.getByLabelText('이메일'), { target: { value: 'member@example.test' } })
  fireEvent.click(screen.getByRole('button', { name: '비밀번호 재설정 메일 보내기' }))
  await screen.findByRole('heading', { name: '안내 메일을 확인해 주세요' })
}

it('stays hidden until the hosted mail template carries the code (flag off)', async () => {
  await reachMailSent()
  expect(screen.queryByLabelText('메일의 6자리 인증번호')).toBeNull()
})

it('appears on the mail-sent screen when enabled, explaining why the same browser matters', async () => {
  process.env.NEXT_PUBLIC_AUTH_RECOVERY_CODE = 'on'
  await reachMailSent()
  expect(screen.getByLabelText('메일의 6자리 인증번호')).toHaveAttribute(
    'autocomplete',
    'one-time-code'
  )
  expect(screen.getByText(/지금 이 화면을 연 브라우저에서만 열립니다/)).toBeInTheDocument()
})

it('verifies with the official recovery OTP and opens the new-password screen', async () => {
  entry()
  enter('123456')
  await waitFor(() =>
    expect(verifyOtp).toHaveBeenCalledWith({
      email: 'member@example.test',
      token: '123456',
      type: 'recovery',
    })
  )
  expect(assign).toHaveBeenCalledWith('/reset-password')
})

it('does not call the service for a malformed code', async () => {
  entry()
  enter('12a4')
  expect(await screen.findByRole('alert')).toHaveTextContent('숫자 6자리')
  expect(verifyOtp).not.toHaveBeenCalled()
})

it('explains a wrong, expired or reused code without revealing whether the account exists', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {})
  verifyOtp.mockResolvedValue({ data: {}, error: { code: 'otp_expired', status: 403 } })
  entry()
  enter('654321')
  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('가장 나중에 온 메일의 번호')
  expect(alert).not.toHaveTextContent('654321')
  // 틀린 번호는 지워서 다시 입력하게 한다
  expect(screen.getByLabelText('메일의 6자리 인증번호')).toHaveValue('')
  expect(assign).not.toHaveBeenCalled()
  expect(JSON.stringify(log.mock.calls)).not.toContain('654321')
  log.mockRestore()
})

it('tells the member to slow down when the service rate-limits attempts', async () => {
  verifyOtp.mockResolvedValue({ data: {}, error: { code: 'over_request_rate_limit', status: 429 } })
  entry()
  enter('111111')
  expect(await screen.findByRole('alert')).toHaveTextContent('몇 분 뒤')
})

it('locks change-email and resend while a code is being checked', async () => {
  process.env.NEXT_PUBLIC_AUTH_RECOVERY_CODE = 'on'
  let finish: (value: unknown) => void = () => {}
  verifyOtp.mockReturnValue(new Promise(resolve => (finish = resolve)))
  await reachMailSent()
  enter('123456')
  expect(await screen.findByRole('button', { name: '이메일 주소 바꾸기' })).toBeDisabled()
  expect(screen.getByRole('button', { name: /다시 보내기/ })).toBeDisabled()
  finish({ data: {}, error: { code: 'otp_expired' } })
  await waitFor(() =>
    expect(screen.getByRole('button', { name: '이메일 주소 바꾸기' })).toBeEnabled()
  )
})
