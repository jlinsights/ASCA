'use client'

import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { RECOVERY_EMAIL_SUBJECT } from '@/lib/auth/recovery-email'
import { Button } from '@/components/ui/button'
import { RecoveryCodeEntry, recoveryCodeEnabled } from './recovery-code'

// 메일은 보통 1분 안에 온다. 이만큼 기다려도 화면에 머물러 있으면 '메일이 안 오나요?'를 스스로 펼쳐 보인다
// (접힌 도움말을 찾지 못하는 분이 많다).
export const MAIL_HELP_OPEN_AFTER_MS = 3 * 60_000

interface AuthMailSentProps {
  kind: 'recovery' | 'signup'
  email: string
  busy: boolean
  waitSeconds: number
  /** 이번 화면에서 메일을 다시 보낸 적이 있는가 — 가장 나중 메일을 누르라고 알린다 */
  resent: boolean
  message: string
  failed: boolean
  captchaWidget: ReactNode
  titleRef: RefObject<HTMLHeadingElement | null>
  backHref: string
  onResend: () => void
  onChangeEmail: () => void
}

export function AuthMailSent({
  kind,
  email,
  busy,
  waitSeconds,
  resent,
  message,
  failed,
  captchaWidget,
  titleRef,
  backHref,
  onResend,
  onChangeEmail,
}: AuthMailSentProps) {
  const { t } = useLanguage()
  const [helpOpen, setHelpOpen] = useState(false)
  const [stillWaiting, setStillWaiting] = useState(false)
  // 인증번호를 확인하는 동안에는 이메일 변경·다시 보내기를 막는다 — 두 단계가 겹치지 않게
  const [codeBusy, setCodeBusy] = useState(false)
  const locked = busy || codeBusy

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStillWaiting(true)
      setHelpOpen(true)
    }, MAIL_HELP_OPEN_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <section className='space-y-5' aria-labelledby='auth-mail-title'>
      <h2 id='auth-mail-title' ref={titleRef} tabIndex={-1} className='font-serif text-2xl'>
        {t('authNativeMailTitle')}
      </h2>
      <p className='break-words'>
        <strong>{email}</strong>
        <br />
        {t('authNativeMailAddress')}
      </p>
      <p role='status'>{t('authNativeEmailSent')}</p>
      {kind === 'recovery' ? (
        <>
          <ol className='list-decimal space-y-3 pl-6'>
            <li>
              {t('authNativeMailSubject')} <strong>{RECOVERY_EMAIL_SUBJECT}</strong>
            </li>
            <li>{t('authNativeMailOpen')}</li>
            <li>{t('authNativeMailExpiry')}</li>
          </ol>
          {resent && (
            <p className='asca-auth__guide'>
              <strong>{t('authNativeLatestMail')}</strong>
            </p>
          )}
          {recoveryCodeEnabled() && <RecoveryCodeEntry email={email} onBusyChange={setCodeBusy} />}
        </>
      ) : (
        <>
          <p>{t('authNativeSignupMail')}</p>
          <p>{t('authNativeArtistLink')}</p>
        </>
      )}
      {stillWaiting && <p role='status'>{t('authNativeMailStillWaiting')}</p>}
      <details
        className='asca-auth__mail-help'
        open={helpOpen}
        onToggle={event => setHelpOpen(event.currentTarget.open)}
      >
        <summary>{t('authNativeMailMissing')}</summary>
        <p>{t('authNativeSpam')}</p>
        <p>{t('authNativeNaverSpam')}</p>
        <p>{t('authNativeDaumSpam')}</p>
        <p>{t('authNativeMailWait')}</p>
        {kind === 'recovery' && <p>{t('authNativeCopyLink')}</p>}
        {captchaWidget}
        <Button
          type='button'
          variant='outline'
          disabled={locked || waitSeconds > 0}
          onClick={onResend}
        >
          {t('authNativeSendAgain')}
          {waitSeconds > 0 && ` (${waitSeconds})`}
        </Button>
        <p>{t('authNativeMailOffice')}</p>
      </details>
      {message && <p role={failed ? 'alert' : 'status'}>{t(message)}</p>}
      <Button type='button' variant='outline' disabled={locked} onClick={onChangeEmail}>
        {t('authNativeChangeEmail')}
      </Button>
      <Link className='asca-auth__link block' href={backHref}>
        {t('authNativeBack')}
      </Link>
    </section>
  )
}
