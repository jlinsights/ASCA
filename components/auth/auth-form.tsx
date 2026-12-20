'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLanguage } from '@/contexts/language-context'
import { TERMS_VERSION } from '@/app/terms-of-service/_data/terms-articles'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { safeAuthRedirect } from '@/lib/auth/supabase/redirect'
import { RECOVERY_EMAIL_SUBJECT } from '@/lib/auth/recovery-email'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordField } from './password-field'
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
  const [message, setMessage] = useState(search.get('error') ? 'authNativeCallback' : '')
  const [failed, setFailed] = useState(!!search.get('error'))
  const [mfaRequired, setMfaRequired] = useState(false)
  // 재설정 화면은 저장이 끝나면 같은 화면에 완료를 보여 준다
  // (바로 이동하면 저장됐는지 알아차리기 어렵다)
  const [saved, setSaved] = useState(false)
  const savedTitle = useRef<HTMLHeadingElement>(null)
  const [sent, setSent] = useState<'recovery' | 'signup' | null>(null)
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
    const code = error && typeof error === 'object' && 'code' in error ? error.code : ''
    setMessage(
      code === 'captcha_failed'
        ? 'authNativeCaptcha'
        : code === 'email_not_confirmed'
          ? 'authNativeUnconfirmed'
          : code === 'user_already_exists' || code === 'email_exists'
            ? 'authNativeExisting'
            : code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit'
              ? 'authNativeTooSoon'
              : mode === 'sign-in' && code === 'invalid_credentials'
                ? 'authNativeInvalid'
                : 'authNativeUnavailable'
    )
    setFailed(code !== 'user_already_exists' && code !== 'email_exists')
    if (mode === 'sign-in') setFailures(value => value + 1)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    setMessage('')
    setFailed(false)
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
        const { data, error: sessionError } = await client.auth.getUser()
        if (sessionError || !data.user) {
          setMessage('authNativeCallback')
          setFailed(true)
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
    } catch (error) {
      reportError(error)
    } finally {
      captcha.reset()
      setBusy(false)
    }
  }

  if (saved)
    return (
      <section className='space-y-5' aria-labelledby='auth-saved-title'>
        <div role='status' className='asca-auth__saved'>
          <h2 id='auth-saved-title' ref={savedTitle} tabIndex={-1} className='font-serif text-2xl'>
            {t('authNativeResetSavedTitle')}
          </h2>
          <p>{t('authNativeResetSavedBody')}</p>
        </div>
        <Button asChild className='w-full'>
          <Link href='/profile?password=updated'>{t('authNativeResetContinue')}</Link>
        </Button>
      </section>
    )

  if (sent)
    return (
      <section className='space-y-5' aria-labelledby='auth-mail-title'>
        <h2
          id='auth-mail-title'
          ref={confirmationTitle}
          tabIndex={-1}
          className='font-serif text-2xl'
        >
          {t('authNativeMailTitle')}
        </h2>
        <p className='break-words'>
          <strong>{email.trim()}</strong>
          <br />
          {t('authNativeMailAddress')}
        </p>
        <p role='status'>{t('authNativeEmailSent')}</p>
        {sent === 'recovery' ? (
          <ol className='list-decimal space-y-3 pl-6'>
            <li>
              {t('authNativeMailSubject')} <strong>{RECOVERY_EMAIL_SUBJECT}</strong>
            </li>
            <li>{t('authNativeMailOpen')}</li>
            <li>{t('authNativeMailExpiry')}</li>
          </ol>
        ) : (
          <p>{t('authNativeSignupMail')}</p>
        )}
        {sent === 'signup' && <p>{t('authNativeArtistLink')}</p>}
        <details className='asca-auth__mail-help'>
          <summary>{t('authNativeMailMissing')}</summary>
          <p>{t('authNativeSpam')}</p>
          <p>{t('authNativeNaverSpam')}</p>
          <p>{t('authNativeDaumSpam')}</p>
          <p>{t('authNativeMailWait')}</p>
          {captcha.widget}
          <Button
            type='button'
            variant='outline'
            disabled={busy || waitSeconds > 0}
            onClick={() => void resend(sent)}
          >
            {t('authNativeSendAgain')}
            {waitSeconds > 0 && ` (${waitSeconds})`}
          </Button>
          <p>{t('authNativeMailOffice')}</p>
        </details>
        {message && <p role={failed ? 'alert' : 'status'}>{t(message)}</p>}
        <Button
          type='button'
          variant='outline'
          disabled={busy}
          onClick={() => {
            setSent(null)
            setMessage('')
          }}
        >
          {t('authNativeChangeEmail')}
        </Button>
        <Link className='asca-auth__link block' href={keepNext('/sign-in')}>
          {t('authNativeBack')}
        </Link>
      </section>
    )

  return (
    <form onSubmit={submit} noValidate className='space-y-5' aria-busy={busy}>
      {(mode === 'sign-in' || signup) && (
        <div
          className={`asca-auth__returning ${failures >= 5 ? 'asca-auth__returning--emphasis' : ''}`}
        >
          <p>
            <strong>{t(signup ? 'authNativeReturningSignup' : 'authNativeReturningTitle')}</strong>
          </p>
          <p>{t('authNativeReturningBody')}</p>
          {!signup && (
            <Link href={keepNext('/sign-up')} onClick={keepEmail} className='asca-auth__link block'>
              {t('authNativeSignUp')} →
            </Link>
          )}
          <Link {...toRecovery} className='asca-auth__link'>
            {t('authNativeNewPassword')} →
          </Link>
        </div>
      )}
      {mode === 'reset' && (
        <ol className='asca-auth__steps list-decimal space-y-1 pl-6'>
          <li>{t('authNativeResetStep1')}</li>
          <li>{t('authNativeResetStep2')}</li>
          <li>{t('authNativeResetStep3')}</li>
        </ol>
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
        {t(
          busy
            ? 'authNativeBusy'
            : signup
              ? 'authNativeSignUp'
              : mode === 'forgot'
                ? 'authNativeRecover'
                : mode === 'reset'
                  ? 'authNativeReset'
                  : 'authNativeSignIn'
        )}
      </Button>
      {(mode === 'forgot' || mode === 'reset') && (
        <Link className='asca-auth__link block' href='/sign-in'>
          {t('authNativeBack')}
        </Link>
      )}
    </form>
  )
}
