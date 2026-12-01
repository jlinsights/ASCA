'use client'

import { useEffect, useRef, useState } from 'react'
import { BookOpen, ExternalLink } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'

// FlipHTML5 오리진은 next.config.js 의 CSP frame-src(THIRD_PARTY.fliphtml5)에 등록돼 있어야 한다.
export const FLIPHTML5_ORIGIN = 'https://online.fliphtml5.com'

interface FlipbookEmbedProps {
  /** 제목 id 접두어 — 한 페이지에 여럿이어도 겹치지 않게 */
  id: string
  /** FlipHTML5 책 주소 (FLIPHTML5_ORIGIN 아래) */
  url: string
  /** 번역 키 — 키 이름은 `${keyPrefix}Eyebrow/Title/Lede/FrameTitle` */
  keyPrefix: string
}

export function FlipbookEmbed({ id, url, keyPrefix }: FlipbookEmbedProps) {
  const { t } = useLanguage()
  const titleId = `${id}-title`
  // FlipHTML5 iframe 은 약 2MB 에 운영사의 광고 추적(Google Ads 쿠키)까지 싣는다.
  // 페이지를 열기만 해도 불러오면 첫 화면이 느려지고 처리방침에 없는 추적이 돈다 — 누를 때만 싣는다.
  const [loaded, setLoaded] = useState(false)
  const frameRef = useRef<HTMLIFrameElement>(null)

  // 누른 버튼이 사라지면 키보드 포커스가 문서 처음으로 돌아간다 — 새로 연 책으로 옮긴다
  useEffect(() => {
    if (loaded) frameRef.current?.focus()
  }, [loaded])

  return (
    <section id={id} aria-labelledby={titleId} className='mb-12 scroll-mt-24'>
      <div className='mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3'>
        <div>
          <p className='mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--accent-text)]'>
            {t(`${keyPrefix}Eyebrow`)}
          </p>
          <h2 id={titleId} className='font-serif text-2xl font-bold text-foreground md:text-3xl'>
            {t(`${keyPrefix}Title`)}
          </h2>
          <p className='mt-2 text-sm text-muted-foreground'>{t(`${keyPrefix}Lede`)}</p>
        </div>
        <a
          href={url}
          target='_blank'
          rel='noopener noreferrer'
          className='inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground underline decoration-temple-gold underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-temple-gold focus-visible:ring-offset-2 rounded-sm'
        >
          {t('flipbookOpen')}
          <ExternalLink aria-hidden='true' className='h-4 w-4' />
        </a>
      </div>

      {/* 원본 임베드 비율: 가로 대비 60%, 좁은 화면에서도 최소 324px */}
      <div className='relative h-0 w-full overflow-hidden rounded-md border border-border bg-muted pt-[max(60%,324px)]'>
        {loaded ? (
          <iframe
            ref={frameRef}
            src={url}
            title={t(`${keyPrefix}FrameTitle`)}
            className='absolute inset-0 h-full w-full border-0'
            allowFullScreen
          />
        ) : (
          <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center'>
            <button
              type='button'
              onClick={() => setLoaded(true)}
              aria-describedby={`${id}-load-note`}
              className='inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-temple-gold focus-visible:ring-offset-2'
            >
              <BookOpen aria-hidden='true' className='h-4 w-4' />
              {t('flipbookLoad')}
            </button>
            <p id={`${id}-load-note`} className='text-xs text-muted-foreground'>
              {t('flipbookLoadNote')}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
