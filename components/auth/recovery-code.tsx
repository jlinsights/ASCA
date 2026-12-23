'use client'

import { useId, useState, type FormEvent } from 'react'
import { useLanguage } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { RECOVERY_CODE_LENGTH } from '@/lib/auth/recovery-email'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * 메일 속 링크는 요청한 브라우저에서만 열린다(PKCE). 휴대전화 등 다른 기기에서 메일을 보는 분은
 * 같은 메일의 6자리 인증번호를 여기에 넣는다 — Supabase verifyOtp(type 'recovery'), 자체 번호 발급 없음.
 * 링크와 번호는 한 벌이라 한쪽을 쓰거나, 다른 브라우저에서 링크를 먼저 누르면 둘 다 더 이상 쓸 수 없다.
 * 운영 메일 템플릿에 번호({{ .Token }})가 들어간 뒤에만 켠다: NEXT_PUBLIC_AUTH_RECOVERY_CODE=on
 */
export function recoveryCodeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_RECOVERY_CODE === 'on'
}

/** Supabase 오류 코드 → 화면 문구. 원문·번호는 화면이나 기록에 남기지 않는다. */
function codeErrorKey(code: string): string {
  if (code === 'otp_expired' || code === 'otp_invalid') return 'authNativeCodeInvalid'
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit')
    return 'authNativeCodeTooMany'
  return 'authNativeUnavailable'
}

export function RecoveryCodeEntry({
  email,
  onBusyChange,
}: {
  email: string
  /** 확인하는 동안 메일 화면의 '이메일 변경'·'다시 보내기'를 막는다 */
  onBusyChange?: (busy: boolean) => void
}) {
  const { t } = useLanguage()
  const id = useId()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const token = code.replace(/\D/g, '')
    if (token.length !== RECOVERY_CODE_LENGTH) {
      setError('authNativeCodeFormat')
      document.getElementById(`${id}-code`)?.focus()
      return
    }
    setBusy(true)
    onBusyChange?.(true)
    setError('')
    try {
      const { error: verifyError } = await createAuthBrowserClient().auth.verifyOtp({
        email,
        token,
        type: 'recovery',
      })
      if (verifyError) throw verifyError
      // 확인된 세션으로 새 비밀번호 화면을 연다 — 화면이 어느 계정인지 다시 보여 준다
      window.location.assign('/reset-password')
    } catch (failure) {
      const errorCode =
        failure && typeof failure === 'object' && 'code' in failure ? String(failure.code) : ''
      setError(codeErrorKey(errorCode))
      setCode('')
      setBusy(false)
      onBusyChange?.(false)
    }
  }

  return (
    <section className='asca-auth__guide' aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className='asca-auth__guide-title'>
        {t('authNativeCodeTitle')}
      </h3>
      <p>{t('authNativeCodeBody')}</p>
      <form onSubmit={submit} noValidate className='space-y-3' aria-busy={busy}>
        <div className='space-y-2'>
          <Label htmlFor={`${id}-code`}>{t('authNativeCodeLabel')}</Label>
          <Input
            id={`${id}-code`}
            name='code'
            inputMode='numeric'
            autoComplete='one-time-code'
            pattern='[0-9]*'
            maxLength={RECOVERY_CODE_LENGTH}
            value={code}
            readOnly={busy}
            onChange={event => {
              setCode(event.target.value.replace(/\D/g, '').slice(0, RECOVERY_CODE_LENGTH))
              setError('')
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
        </div>
        {error && (
          <p id={`${id}-error`} role='alert' className='text-destructive'>
            {t(error)}
          </p>
        )}
        <Button type='submit' disabled={busy} className='w-full'>
          {t(busy ? 'authNativeBusy' : 'authNativeCodeSubmit')}
        </Button>
      </form>
    </section>
  )
}
