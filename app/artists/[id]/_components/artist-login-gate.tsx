import Link from 'next/link'
import type { ArtistLocked } from './artist-teaser'

type Translate = (key: string) => string

/** 로그인하면 볼 수 있는 것 — 개수가 있는 항목만 한 줄로 */
function lockedSummary(locked: ArtistLocked, t: Translate): string {
  const parts = [
    locked.portrait ? t('adGatePortrait') : null,
    locked.bio ? t('adGateBio') : null,
    locked.career > 0 ? t('adGateCareer').replace('{count}', String(locked.career)) : null,
    locked.works > 0 ? t('adGateWorks').replace('{count}', String(locked.works)) : null,
  ].filter((part): part is string => Boolean(part))
  return parts.join(' · ')
}

/**
 * 로그인하지 않은 방문자에게 사진·경력·작품 대신 보이는 안내.
 * 로그인·가입 뒤 이 작가 페이지로 돌아오도록 next 를 단다(auth-form 이 같은 사이트 주소만 받는다).
 */
export function ArtistLoginGate({
  locked,
  returnPath,
  t,
}: {
  locked: ArtistLocked
  returnPath: string
  t: Translate
}) {
  const next = encodeURIComponent(returnPath)
  return (
    <section className='ap-section ap-gate' aria-labelledby='ap-gate-title'>
      <h2 id='ap-gate-title' className='ap-gate__title'>
        {t('adGateTitle')}
      </h2>
      <p className='ap-gate__summary'>{lockedSummary(locked, t)}</p>
      <p className='ap-gate__body'>{t('adGateBody')}</p>
      <div className='ap-gate__actions'>
        <Link href={`/sign-in?next=${next}`} className='ap-btn ap-btn--gold'>
          {t('adGateSignIn')}
        </Link>
        <Link href={`/sign-up?next=${next}`} className='ap-btn ap-btn--ghost'>
          {t('adGateSignUp')}
        </Link>
      </div>
    </section>
  )
}
