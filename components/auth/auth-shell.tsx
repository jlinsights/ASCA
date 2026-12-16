'use client'

import { Suspense, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { safeAuthRedirect } from '@/lib/auth/supabase/redirect'
import { useLanguage } from '@/contexts/language-context'
import { MemberHelp } from './member-help'

export type AuthVariant = 'sign-in' | 'sign-up'

interface AuthArt {
  src: string
  phrase: string
  labelKey: string
  glossKey: string
  altKey: string
}

// 패널 글귀는 이미지에 실제로 쓰인 것(입춘첩) 또는 협회 표어만 쓴다.
// 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) 원본이 그대로 나간다 — 1200px WebP 로 줄여 둔 파일을 쓴다.
const ART: Record<AuthVariant, AuthArt> = {
  'sign-in': {
    src: '/images/programs/calligraphy-scene-3.webp',
    phrase: '立春大吉 建陽多慶',
    labelKey: 'authArtSignInLabel',
    glossKey: 'authArtSignInGloss',
    altKey: 'authArtSignInAlt',
  },
  'sign-up': {
    src: '/images/programs/calligraphy-scene-5.webp',
    phrase: '法古創新 · 人書俱老',
    labelKey: 'authArtSignUpLabel',
    glossKey: 'homeHeroGloss',
    altKey: 'authArtSignUpAlt',
  },
}

const COPY = {
  'sign-in': {
    eyebrow: 'authSignInEyebrow',
    title: 'authSignInTitle',
    lede: 'authSignInLede',
    switchText: 'authSignInSwitch',
    switchLink: 'authSignInSwitchLink',
    switchHref: '/sign-up',
  },
  'sign-up': {
    eyebrow: 'authSignUpEyebrow',
    title: 'authSignUpTitle',
    lede: 'authSignUpLede',
    switchText: 'authSignUpSwitch',
    switchLink: 'authSignUpSwitchLink',
    switchHref: '/sign-in',
  },
} as const

interface AuthShellProps {
  variant: AuthVariant
  children: ReactNode
  titleKey?: string
  ledeKey?: string
}

export function AuthShell({ variant, children, titleKey, ledeKey }: AuthShellProps) {
  const { t, language } = useLanguage()
  const copy = COPY[variant]
  const art = ART[variant]
  const captionId = `asca-auth-caption-${variant}`
  // 중국어는 글귀 자체가 원문이라 풀이를 되풀이하지 않는다.
  const showGloss = language !== 'zh'

  return (
    <div className='asca-auth' data-variant={variant}>
      <section className='asca-auth__form' aria-labelledby='asca-auth-title'>
        <div className='asca-auth__form-inner'>
          <p className='asca-auth__eyebrow'>{t(copy.eyebrow)}</p>
          <h1 id='asca-auth-title' className='asca-auth__title'>
            {t(titleKey || copy.title)}
          </h1>
          <p className='asca-auth__lede'>{t(ledeKey || copy.lede)}</p>

          <div className='asca-auth__widget'>{children}</div>

          <p className='asca-auth__switch'>
            {t(copy.switchText)}{' '}
            <Suspense fallback={<SwitchLink href={copy.switchHref} label={t(copy.switchLink)} />}>
              <SwitchLinkKeepingNext href={copy.switchHref} label={t(copy.switchLink)} />
            </Suspense>
          </p>
          <MemberHelp />
        </div>

        <footer className='asca-auth__legal'>
          <Link href='/'>{t('authHome')}</Link>
          <Link href='/terms-of-service'>{t('authTerms')}</Link>
          <Link href='/privacy-policy'>{t('authPrivacy')}</Link>
        </footer>
      </section>

      <figure className='asca-auth__art' aria-labelledby={captionId}>
        <Image
          src={art.src}
          alt={t(art.altKey)}
          fill
          // 모바일 LCP 사진 — priority(Next 16 폐지 예정)는 미리 받기 우선순위가 Low 였다
          preload
          fetchPriority='high'
          sizes='(max-width: 1023px) 100vw, 50vw'
          className='asca-auth__art-img'
        />
        <span className='asca-auth__seal' lang='zh-Hant' aria-hidden='true'>
          印
        </span>
        <figcaption id={captionId} className='asca-auth__caption'>
          <span className='asca-auth__caption-label'>{t(art.labelKey)}</span>
          <span className='asca-auth__caption-phrase' lang='zh-Hant'>
            {art.phrase}
          </span>
          {showGloss && <span className='asca-auth__caption-gloss'>{t(art.glossKey)}</span>}
        </figcaption>
      </figure>
    </div>
  )
}

function SwitchLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className='asca-auth__link'>
      {label}
    </Link>
  )
}

/** 로그인↔가입 전환에도 돌아올 주소(next)를 넘긴다 — 같은 사이트 주소만 받는다 */
function SwitchLinkKeepingNext({ href, label }: { href: string; label: string }) {
  const raw = useSearchParams().get('next')
  const target = raw ? `${href}?next=${encodeURIComponent(safeAuthRedirect(raw))}` : href
  return <SwitchLink href={target} label={label} />
}
