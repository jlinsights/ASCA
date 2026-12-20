'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { Button } from '@/components/ui/button'

/**
 * 새 비밀번호 화면은 메일 링크로만 열린다. 링크가 통하지 않았으면(로그인 세션 없음) 비밀번호를 입력하기 전에
 * 바로 알린다. 연결 오류처럼 세션 유무를 알 수 없으면 양식을 그대로 두고, 저장할 때 다시 확인한다.
 */
export function useRecoverySessionMissing(enabled: boolean): boolean {
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let active = true
    void (async () => {
      try {
        const { data, error } = await createAuthBrowserClient().auth.getUser()
        const status = error && 'status' in error ? error.status : undefined
        const noSession =
          !error || error.name === 'AuthSessionMissingError' || status === 401 || status === 403
        if (active && !data?.user && noSession) setMissing(true)
      } catch {
        /* 세션 유무를 모른다 — 양식을 그대로 둔다 */
      }
    })()
    return () => {
      active = false
    }
  }, [enabled])
  return missing
}

/** 비밀번호 찾기 메일을 보내기 전 — 앞으로 할 일과, 가장 흔히 막히는 '다른 기기에서 열기'를 미리 알린다 */
export function RecoveryBeforeSend() {
  const { t } = useLanguage()
  return (
    <section className='asca-auth__guide' aria-labelledby='auth-before-title'>
      <h2 id='auth-before-title' className='asca-auth__guide-title'>
        {t('authNativeBeforeTitle')}
      </h2>
      <ol className='list-decimal space-y-1 pl-6'>
        <li>{t('authNativeBeforeStep1')}</li>
        <li>{t('authNativeBeforeStep2')}</li>
        <li>{t('authNativeBeforeStep3')}</li>
      </ol>
      <p>
        <strong>{t('authNativeSameDevice')}</strong>
      </p>
    </section>
  )
}

/** 새 비밀번호 화면 — 무엇을 어디에 넣는지 차례로 알린다 */
export function ResetSteps() {
  const { t } = useLanguage()
  return (
    <ol className='asca-auth__steps list-decimal space-y-1 pl-6'>
      <li>{t('authNativeResetStep1')}</li>
      <li>{t('authNativeResetStep2')}</li>
      <li>{t('authNativeResetStep3')}</li>
    </ol>
  )
}

/**
 * 메일 속 링크가 열리지 않았을 때 — 링크는 요청한 브라우저에서만 열린다(PKCE).
 * 다른 기기·휴대전화 메일 앱에서 누른 경우가 가장 흔하므로 이유를 먼저 보여 주고 새 링크로 이끈다.
 * withAction: 새 비밀번호 화면처럼 아래에 요청 양식이 없는 곳에서 '새 링크 받기' 버튼을 붙인다.
 */
export function RecoveryLinkFailed({ withAction = false }: { withAction?: boolean }) {
  const { t } = useLanguage()
  return (
    <div role='alert' className='asca-auth__guide asca-auth__guide--alert'>
      <p className='asca-auth__guide-title'>{t('authNativeLinkFailedTitle')}</p>
      <p>{t('authNativeLinkFailedBody')}</p>
      <ul className='list-disc space-y-1 pl-6'>
        <li>{t('authNativeLinkCauseDevice')}</li>
        <li>{t('authNativeLinkCauseTime')}</li>
        <li>{t('authNativeLinkCauseUsed')}</li>
        <li>{t('authNativeLinkCauseOld')}</li>
      </ul>
      <p>{t('authNativeCopyLink')}</p>
      {withAction && (
        <Button asChild className='w-full'>
          <Link href='/forgot-password'>{t('authNativeLinkFailedAction')}</Link>
        </Button>
      )}
    </div>
  )
}
