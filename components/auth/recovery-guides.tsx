'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { createAuthBrowserClient, pinAuthSession } from '@/lib/auth/supabase/browser'
import { Button } from '@/components/ui/button'
import { isRecoverySession, tokenIssuedAt } from '@/lib/auth/recovery-session'

/**
 * 새 비밀번호 화면의 상태.
 * - checking: 메일 확인 세션을 확인하는 중 — 입력 양식도, 성공·실패 안내도 아직 보이지 않는다
 * - ready: 메일 링크·인증번호로 막 확인된 세션 — 이 계정(email)의 새 비밀번호를 받는다
 * - invalid: 세션이 없다(링크 없이 열었거나, 링크가 만료·사용됨)
 * - signed-in: 로그인은 되어 있지만 메일 확인으로 들어온 세션이 아니다 — 다른 계정과 헷갈리지 않게 막는다
 * - error: 연결 문제로 확인하지 못했다 — 다시 확인하게 한다
 */
export type RecoveryState =
  | { status: 'checking' }
  | { status: 'ready'; email: string; userId: string }
  | { status: 'invalid' }
  | { status: 'signed-in'; email: string; userId: string }
  | { status: 'error' }

type Auth = ReturnType<typeof createAuthBrowserClient>['auth']

/** 메일 확인 세션인지 판단한다. auth 를 주면 그 클라이언트의 세션(토큰 하나)으로만 판단한다. */
export async function checkRecoverySession(
  auth: Auth = createAuthBrowserClient().auth
): Promise<RecoveryState> {
  try {
    const { data, error } = await auth.getUser()
    if (!data?.user) {
      const status = error && 'status' in error ? error.status : undefined
      const noSession =
        !error || error.name === 'AuthSessionMissingError' || status === 401 || status === 403
      return noSession ? { status: 'invalid' } : { status: 'error' }
    }
    const { data: level, error: levelError } = await auth.mfa.getAuthenticatorAssuranceLevel()
    if (levelError || !level) return { status: 'error' }
    const email = data.user.email ?? ''
    const userId = data.user.id
    const { data: current } = await auth.getSession()
    return isRecoverySession(
      level.currentAuthenticationMethods,
      tokenIssuedAt(current?.session?.access_token)
    )
      ? { status: 'ready', email, userId }
      : { status: 'signed-in', email, userId }
  } catch {
    return { status: 'error' }
  }
}

/**
 * 저장 직전 확인 — 지금 브라우저 세션의 토큰 하나를 고정해, 계정·메일 확인·2단계 확인 판단과 저장을 모두 그 토큰으로 한다.
 * 확인과 저장 사이에 다른 탭이 세션을 바꿔도 저장 대상이 바뀌지 않는다. auth 가 없으면 저장하지 않는다.
 */
export async function checkPinnedRecovery(): Promise<{ state: RecoveryState; auth?: Auth }> {
  try {
    const { data } = await createAuthBrowserClient().auth.getSession()
    const token = data?.session?.access_token
    if (!token) return { state: await checkRecoverySession() }
    const pinned = await pinAuthSession(token)
    // 고정하지 못하면 저장할 수 없다 — 조용히 끝내지 않고 다시 확인할 수 있는 오류로 보인다
    if (pinned.error) return { state: { status: 'error' } }
    const auth = pinned.auth as unknown as Auth
    return { state: await checkRecoverySession(auth), auth }
  } catch {
    return { state: { status: 'error' } }
  }
}

/** 화면에 보인 계정과 지금 세션의 계정이 다른가 — 다른 탭에서 다른 계정의 복구를 마친 경우. 그러면 저장하지 않는다 */
export function accountChanged(shown: RecoveryState, current: RecoveryState): boolean {
  return current.status === 'ready' && (shown.status !== 'ready' || shown.userId !== current.userId)
}

export function useRecoveryState(enabled: boolean) {
  const [state, setState] = useState<RecoveryState>({ status: 'checking' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let active = true
    setState({ status: 'checking' })
    // 화면을 열 때도 토큰 하나로 계정과 메일 확인을 함께 읽는다 — 다른 탭이 바꿔도 섞이지 않게
    void checkPinnedRecovery().then(result => {
      if (active) setState(result.state)
    })
    return () => {
      active = false
    }
  }, [enabled, attempt])
  return { state, setState, retry: () => setAttempt(value => value + 1) }
}

/** 로그인은 되어 있지만 메일 확인으로 들어온 화면이 아닐 때 — 지금 계정을 보여 주고 메일 확인으로 이끈다 */
export function RecoveryNotFromMail({ email }: { email: string }) {
  const { t } = useLanguage()
  return (
    <div role='alert' className='asca-auth__guide asca-auth__guide--alert'>
      <p className='asca-auth__guide-title'>{t('authNativeResetNotFromMailTitle')}</p>
      {email && (
        <p className='break-words'>
          {t('authNativeResetSignedInAs')} <strong>{email}</strong>
        </p>
      )}
      <p>{t('authNativeResetNotFromMailBody')}</p>
      <Button asChild className='w-full'>
        <Link href='/forgot-password'>{t('authNativeLinkFailedAction')}</Link>
      </Button>
    </div>
  )
}

/** 새 비밀번호 화면에서 아직 양식을 열 수 없을 때 — 확인 중·일반 로그인·연결 오류·링크 무효 */
export function RecoveryNotReady({
  state,
  onRetry,
}: {
  state: Exclude<RecoveryState, { status: 'ready' }>
  onRetry: () => void
}) {
  const { t } = useLanguage()
  if (state.status === 'checking') return <p role='status'>{t('authNativeResetChecking')}</p>
  const signedIn = state.status === 'signed-in'
  return (
    <div className='space-y-5'>
      {signedIn ? (
        <RecoveryNotFromMail email={state.email} />
      ) : state.status === 'error' ? (
        <RecoveryCheckFailed onRetry={onRetry} />
      ) : (
        <RecoveryLinkFailed withAction />
      )}
      <Link className='asca-auth__link block' href={signedIn ? '/profile' : '/sign-in'}>
        {t(signedIn ? 'authNativeResetBackToAccount' : 'authNativeBack')}
      </Link>
    </div>
  )
}

/** 연결 문제로 확인하지 못했을 때 — 양식을 열지 않고 다시 확인하게 한다 */
export function RecoveryCheckFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useLanguage()
  return (
    <div role='alert' className='asca-auth__guide asca-auth__guide--alert'>
      <p className='asca-auth__guide-title'>{t('authNativeResetCheckFailed')}</p>
      <p>{t('authNativeHelp')}</p>
      <Button type='button' variant='outline' className='w-full' onClick={onRetry}>
        {t('authNativeRetry')}
      </Button>
    </div>
  )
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

/** 새 비밀번호 화면 — 확인된 계정과, 무엇을 어디에 넣는지 차례로 알린다 */
export function ResetSteps({ email }: { email: string }) {
  const { t } = useLanguage()
  return (
    <>
      <div role='status' className='asca-auth__guide'>
        <p className='asca-auth__guide-title'>{t('authNativeResetReady')}</p>
        {email && (
          <p className='break-words'>
            {t('authNativeResetAccount')} <strong>{email}</strong>
          </p>
        )}
      </div>
      <ol className='asca-auth__steps list-decimal space-y-1 pl-6'>
        <li>{t('authNativeResetStep1')}</li>
        <li>{t('authNativeResetStep2')}</li>
        <li>{t('authNativeResetStep3')}</li>
      </ol>
    </>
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
