'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLanguage } from '@/contexts/language-context'
import { TERMS_VERSION } from '@/app/terms-of-service/_data/terms-articles'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { safeAuthRedirect } from '@/lib/auth/supabase/redirect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authErrorKey, SUBMIT_LABEL_KEY } from './auth-errors'
import { AuthMailSent } from './auth-mail-sent'
import { AuthPasswordSaved } from './auth-password-saved'
import { PasswordField } from './password-field'
import {
  checkRecoverySession,
  RecoveryBeforeSend,
  RecoveryCheckFailed,
  RecoveryLinkFailed,
  RecoveryNotFromMail,
  ResetSteps,
  useRecoveryState,
} from './recovery-guides'
import { TypingHint } from './typing-hints'
import { handOffEmail, savedRecoveryEmail, takeHandedOffEmail } from './email-handoff'
import { useAuthCaptcha } from './turnstile'

export type AuthFormMode = 'sign-in' | 'sign-up' | 'forgot' | 'reset'

// Supabase Auth 의 최소 비밀번호 길이 설정과 같아야 한다 — 서버가 더 길면 저장이 거부된다.
export const MIN_PASSWORD_LENGTH = 8

export function AuthForm({ mode }: { mode: AuthFormMode }) {
  const { t, language } = useLanguage()
  const search = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [emailInvalid, setEmailInvalid] = useState(false)
  const [nameInvalid, setNameInvalid] = useState(false)
  const [consentInvalid, setConsentInvalid] = useState(false)
  const [passwordInvalid, setPasswordInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  // 비밀번호 찾기 메일의 링크가 열리지 않으면 콜백이 ?error= 로 돌려보낸다 — 이유와 새 링크 받는 법을 크게 보여 준다
  const [linkFailed, setLinkFailed] = useState(mode === 'forgot' && !!search.get('error'))
  const [message, setMessage] = useState(
    search.get('error') && mode !== 'forgot' ? 'authNativeCallback' : ''
  )
  const [failed, setFailed] = useState(!!search.get('error') && mode !== 'forgot')
  const [mfaRequired, setMfaRequired] = useState(false)
  // 재설정 화면은 저장이 끝나면 같은 화면에 완료를 보여 준다
  // (바로 이동하면 저장됐는지 알아차리기 어렵다)
  const [saved, setSaved] = useState(false)
  const savedTitle = useRef<HTMLHeadingElement>(null)
  const [sent, setSent] = useState<'recovery' | 'signup' | null>(null)
  const [resent, setResent] = useState(false)
  const [retryAt, setRetryAt] = useState(0)
  const [waitSeconds, setWaitSeconds] = useState(0)
  const [failures, setFailures] = useState(0)
  const confirmationTitle = useRef<HTMLHeadingElement>(null)
  const captcha = useAuthCaptcha(mode !== 'reset', language, {
    loadFailed: t('authNativeCaptchaLoad'),
    retry: t('authNativeCaptchaRetry'),
  })
  const next = safeAuthRedirect(search.get('next'))
  // 로그인↔가입을 오가도 돌아올 주소(next)를 잃지 않게 — 작가 페이지에서 온 방문자가 가입해도 그 페이지로 돌아온다
  const keepNext = (path: string) =>
    search.get('next') ? `${path}?next=${encodeURIComponent(next)}` : path
  const signup = mode === 'sign-up'
  const newPassword = signup || mode === 'reset'
  // 이메일은 주소가 아니라 이 탭 저장소로 넘긴다(email-handoff)
  const keepEmail = () => handOffEmail(email.trim())
  const toRecovery = { href: '/forgot-password', onClick: keepEmail }
  const mismatch = newPassword && confirmTouched && password !== confirm

  useEffect(() => {
    const initial = takeHandedOffEmail() ?? (mode === 'forgot' ? savedRecoveryEmail() : null)
    if (initial) setEmail(initial)
  }, [mode])

  // 재설정 화면: 메일 확인 세션이 확인되기 전에는 양식도 성공 안내도 보이지 않는다
  const recovery = useRecoveryState(mode === 'reset')

  useEffect(() => {
    if (sent) confirmationTitle.current?.focus()
  }, [sent])
  useEffect(() => {
    if (saved) savedTitle.current?.focus()
  }, [saved])
  useEffect(() => {
    if (!retryAt) return
    const tick = () => setWaitSeconds(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [retryAt])

  function showSent(kind: 'recovery' | 'signup') {
    setWaitSeconds(60)
    setSent(kind)
    setRetryAt(Date.now() + 60_000)
    setMessage('')
    setFailed(false)
  }
  function callbackUrl(recovery: boolean) {
    const callback = new URL('/auth/callback', window.location.origin)
    callback.searchParams.set('next', recovery ? '/reset-password' : next)
    return callback.toString()
  }
  function reportError(error: unknown) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
    setMessage(authErrorKey(code, mode))
    setFailed(code !== 'user_already_exists' && code !== 'email_exists')
    if (mode === 'sign-in') setFailures(value => value + 1)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    setMessage('')
    setFailed(false)
    setLinkFailed(false)
    setEmailInvalid(false)
    setPasswordInvalid(false)
    setNameInvalid(false)
    setConsentInvalid(false)
    setMfaRequired(false)
    if (signup && !String(form.get('name') || '').trim()) {
      setNameInvalid(true)
      document.getElementById('auth-name')?.focus()
      return
    }
    if (mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailInvalid(true)
      document.getElementById('auth-email')?.focus()
      return
    }
    if (
      mode !== 'forgot' &&
      (!password || (newPassword && password.length < MIN_PASSWORD_LENGTH))
    ) {
      setPasswordInvalid(true)
      document.getElementById('auth-password')?.focus()
      return
    }
    if (newPassword && password !== confirm) {
      setConfirmTouched(true)
      document.getElementById('auth-confirm')?.focus()
      return
    }
    if (signup && form.get('terms') !== 'on') {
      setConsentInvalid(true)
      document.getElementById('auth-terms')?.focus()
      return
    }
    if (captcha.missing) {
      setMessage('authNativeCaptcha')
      setFailed(true)
      return
    }
    setBusy(true)
    try {
      const client = createAuthBrowserClient()
      if (mode === 'forgot') {
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: callbackUrl(true),
          ...captcha.options,
        })
        if (error) throw error
        try {
          sessionStorage.setItem(
            'asca-recovery-email',
            JSON.stringify({ email: email.trim(), at: Date.now() })
          )
        } catch {
          /* Optional address convenience only; passwords are never persisted. */
        }
        showSent('recovery')
      } else if (signup) {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: callbackUrl(false),
            ...captcha.options,
            data: {
              full_name: String(form.get('name') || '').trim(),
              locale: language,
              terms_version: TERMS_VERSION,
            },
          },
        })
        if (error) throw error
        // Supabase may obfuscate an already-confirmed account instead of returning an error.
        if (data?.user?.identities?.length === 0) {
          setMessage('authNativeExisting')
          return
        }
        showSent('signup')
      } else if (mode === 'reset') {
        // 저장 직전에 다시 확인한다 — 그사이 로그아웃·다른 계정 로그인·시간 초과가 있을 수 있다
        const current = await checkRecoverySession()
        if (current.status !== 'ready') {
          recovery.setState(current)
          return
        }
        const { data: level, error: levelError } =
          await client.auth.mfa.getAuthenticatorAssuranceLevel()
        if (levelError) throw levelError
        if (level.nextLevel === 'aal2' && level.currentLevel !== 'aal2') {
          setMfaRequired(true)
          return
        }
        const { error } = await client.auth.updateUser({ password })
        if (error) throw error
        try {
          sessionStorage.removeItem('asca-recovery-email')
        } catch {
          /* Storage may be unavailable. */
        }
        // Recovery already established a signed-in session. Confirm the save on this screen first;
        // the member space link keeps the session.
        setPassword('')
        setConfirm('')
        setSaved(true)
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
          ...(captcha.enabled ? { options: captcha.options } : {}),
        })
        if (error) throw error
        const response = await fetch('/api/auth/session', {
          cache: 'no-store',
          credentials: 'same-origin',
        })
        if (!response.ok || !(await response.json()).account) throw new Error('AUTH_UNAVAILABLE')
        window.location.assign(next)
      }
    } catch (error) {
      reportError(error)
    } finally {
      captcha.reset()
      setBusy(false)
    }
  }

  async function resend(kind: 'recovery' | 'signup') {
    if (busy || Date.now() < retryAt) return
    if (captcha.missing) {
      setMessage('authNativeCaptcha')
      setFailed(true)
      return
    }
    setBusy(true)
    setMessage('')
    setFailed(false)
    try {
      const auth = createAuthBrowserClient().auth
      const { error } =
        kind === 'recovery'
          ? await auth.resetPasswordForEmail(email.trim(), {
              redirectTo: callbackUrl(true),
              ...captcha.options,
            })
          : await auth.resend({
              type: 'signup',
              email: email.trim(),
              options: { emailRedirectTo: callbackUrl(false), ...captcha.options },
            })
      if (error) throw error
      showSent(kind)
      setResent(true)
    } catch (error) {
      reportError(error)
    } finally {
      captcha.reset()
      setBusy(false)
    }
  }

  if (saved) return <AuthPasswordSaved titleRef={savedTitle} />

  if (sent)
    return (
      <AuthMailSent
        kind={sent}
        email={email.trim()}
        busy={busy}
        waitSeconds={waitSeconds}
        resent={resent}
        message={message}
        failed={failed}
        captchaWidget={captcha.widget}
        titleRef={confirmationTitle}
        backHref={keepNext('/sign-in')}
        onResend={() => void resend(sent)}
        onChangeEmail={() => {
          setSent(null)
          setResent(false)
          setMessage('')
        }}
      />
    )

  if (mode === 'reset' && recovery.state.status !== 'ready') {
    const state = recovery.state
    if (state.status === 'checking') return <p role='status'>{t('authNativeResetChecking')}</p>
    return (
      <div className='space-y-5'>
        {state.status === 'signed-in' ? (
          <RecoveryNotFromMail email={state.email} />
        ) : state.status === 'error' ? (
          <RecoveryCheckFailed onRetry={recovery.retry} />
        ) : (
          <RecoveryLinkFailed withAction />
        )}
        <Link
          className='asca-auth__link block'
          href={state.status === 'signed-in' ? '/profile' : '/sign-in'}
        >
          {t(state.status === 'signed-in' ? 'authNativeResetBackToAccount' : 'authNativeBack')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className='space-y-5' aria-busy={busy}>
      {signup && (
        <div className='asca-auth__returning'>
          <p>
            <strong>{t('authNativeReturningSignup')}</strong>
          </p>
          <p>{t('authNativeReturningBody')}</p>
          <Link {...toRecovery} className='asca-auth__link'>
            {t('authNativeNewPassword')} →
          </Link>
        </div>
      )}
      {mode === 'forgot' && (linkFailed ? <RecoveryLinkFailed /> : <RecoveryBeforeSend />)}
      {mode === 'reset' && recovery.state.status === 'ready' && (
        <ResetSteps email={recovery.state.email} />
      )}
      {mfaRequired && (
        <div role='alert' className='space-y-2 text-destructive'>
          <p>{t('authNativeResetNotSaved')}</p>
          <Link className='asca-auth__link block' href='/auth/mfa?next=/reset-password'>
            {t('authNativeMfaRecovery')} →
          </Link>
        </div>
      )}
      {signup && (
        <div className='space-y-2'>
          <Label htmlFor='auth-name'>{t('authNativeName')}</Label>
          <Input
            id='auth-name'
            name='name'
            autoComplete='name'
            maxLength={100}
            required
            aria-invalid={nameInvalid || undefined}
            aria-describedby={nameInvalid ? 'auth-name-error' : undefined}
          />
          {nameInvalid && (
            <p id='auth-name-error' role='alert' className='text-destructive'>
              {t('authNativeNameRequired')}
            </p>
          )}
        </div>
      )}
      {mode !== 'reset' && (
        <div className='space-y-2'>
          <Label htmlFor='auth-email'>{t('authNativeEmail')}</Label>
          <Input
            id='auth-email'
            name='email'
            type='email'
            inputMode='email'
            autoComplete='email'
            maxLength={254}
            required
            value={email}
            readOnly={busy}
            onChange={event => {
              setEmail(event.target.value)
              setEmailInvalid(false)
            }}
            aria-invalid={emailInvalid || undefined}
            aria-describedby={emailInvalid ? 'auth-email-error' : undefined}
          />
          <TypingHint id='auth-email-typing' value={email} />
          {emailInvalid && (
            <p id='auth-email-error' role='alert' className='text-destructive'>
              {t('authNativeEmailError')}
            </p>
          )}
        </div>
      )}
      {mode !== 'forgot' && (
        <>
          <PasswordField
            id='auth-password'
            label={t(mode === 'reset' ? 'authNativeNewPasswordLabel' : 'authNativePassword')}
            value={password}
            onChange={value => {
              setPassword(value)
              setPasswordInvalid(false)
            }}
            newPassword={newPassword}
            invalid={passwordInvalid}
          />
          {passwordInvalid && (
            <p id='auth-password-error' role='alert' className='text-destructive'>
              {t(newPassword ? 'authNativePasswordHint' : 'authNativePasswordRequired')}
            </p>
          )}
          {newPassword && (
            <p id='auth-password-hint'>
              {password.length >= MIN_PASSWORD_LENGTH ? '✓ ' : ''}
              {t('authNativePasswordHint')}
            </p>
          )}
        </>
      )}
      {mode === 'sign-in' && (
        <Link {...toRecovery} className='asca-auth__link block'>
          {t('authNativeForgot')}
        </Link>
      )}
      {newPassword && (
        <>
          <PasswordField
            id='auth-confirm'
            label={t(mode === 'reset' ? 'authNativeNewPasswordConfirm' : 'authNativeConfirm')}
            value={confirm}
            onChange={setConfirm}
            onBlur={() => setConfirmTouched(true)}
            newPassword
            invalid={mismatch}
          />
          {mismatch && (
            <p id='auth-confirm-error' role='alert' className='text-destructive'>
              {t('authNativeMismatch')}
            </p>
          )}
        </>
      )}
      {signup && (
        <div className='space-y-3'>
          <p>{t('authNativeArtistLink')}</p>
          <label className='flex min-h-12 items-start gap-3'>
            <input
              id='auth-terms'
              type='checkbox'
              name='terms'
              required
              aria-invalid={consentInvalid || undefined}
              aria-describedby={consentInvalid ? 'auth-terms-error' : undefined}
              className='mt-2 h-6 w-6 shrink-0 accent-primary'
            />
            <span>{t('authNativeAgree')}</span>
          </label>
          {consentInvalid && (
            <p id='auth-terms-error' role='alert' className='text-destructive'>
              {t('authNativeConsentRequired')}
            </p>
          )}
          <p>{t('authNativeMembership')}</p>
        </div>
      )}
      {message && (
        <div className='space-y-2'>
          <p role={failed ? 'alert' : 'status'} className={failed ? 'text-destructive' : ''}>
            {t(message)}
          </p>
          {['authNativeInvalid', 'authNativeExisting', 'authNativeCallback'].includes(message) && (
            <Link {...toRecovery} className='asca-auth__link block'>
              {t('authNativeNewPassword')} →
            </Link>
          )}
          {message === 'authNativeUnconfirmed' && (
            <Button
              type='button'
              variant='outline'
              disabled={busy}
              onClick={() => void resend('signup')}
            >
              {t('authNativeResend')}
            </Button>
          )}
        </div>
      )}
      {captcha.widget}
      <Button type='submit' disabled={busy} className='w-full'>
        {t(busy ? 'authNativeBusy' : SUBMIT_LABEL_KEY[mode])}
      </Button>
      {mode === 'sign-in' && (
        // 입력란과 로그인 버튼을 먼저 보이고, 예전 홈페이지 회원 안내는 짧게 아래에 둔다.
        // 로그인에 여러 번 실패하면 이 안내를 강조한다.
        <div
          className={`asca-auth__returning ${failures >= 5 ? 'asca-auth__returning--emphasis' : ''}`}
        >
          <p>
            <strong>{t('authNativeReturningTitle')}</strong>
          </p>
          <p>{t('authNativeReturningBody')}</p>
          <Link href={keepNext('/sign-up')} onClick={keepEmail} className='asca-auth__link block'>
            {t('authNativeSignUp')} →
          </Link>
          <Link {...toRecovery} className='asca-auth__link block'>
            {t('authNativeNewPassword')} →
          </Link>
        </div>
      )}
      {(mode === 'forgot' || mode === 'reset') && (
        <Link className='asca-auth__link block' href='/sign-in'>
          {t('authNativeBack')}
        </Link>
      )}
    </form>
  )
}
