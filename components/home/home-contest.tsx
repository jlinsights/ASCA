'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { CONTEST_23, type ContestPhase } from '@/app/contests/_components/contest-23-data'
import { contestDate, contestTitle } from '@/app/contests/_components/contest-i18n'
import { EnglishTitle } from '@/components/brand/english-title'
import { CONTEST_POSTER } from './home-data'
import { DEADLINE_TIME, useContestPhase } from './home-next-contest'

/** 진행 중인 회차 — 어두운 바탕에 공식 포스터 한 장과 최소한의 글. 전시가 끝나면 내린다 */
export function HomeContest({ initialPhase }: { initialPhase: ContestPhase }) {
  const { language, t } = useLanguage()
  const localized = useLocalizedHref()
  const phase = useContestPhase(initialPhase)
  if (phase === 'closed') return null

  const title = contestTitle(language)
  const day = contestDate(CONTEST_23.deadline, language)
  const deadline = language === 'en' ? `${day}, ${DEADLINE_TIME} KST` : `${day} ${DEADLINE_TIME}`
  const period = `${contestDate(CONTEST_23.exhibitionStart, language)} – ${contestDate(CONTEST_23.exhibitionEnd, language, false)}`

  return (
    <section id='contest' className='asca-ink' aria-labelledby='asca-contest-title'>
      <div className='asca-contest'>
        <Image
          className='asca-contest__poster'
          src={CONTEST_POSTER.src}
          width={CONTEST_POSTER.width}
          height={CONTEST_POSTER.height}
          alt={`${title} ${t('homeContestPoster')}`}
          sizes='(max-width: 960px) 80vw, 480px'
        />
        <div className='asca-contest__copy'>
          <p className='asca-eyebrow'>{t('homeQuickContests')}</p>
          <h2 id='asca-contest-title' className='asca-contest__title'>
            {title}
          </h2>
          <EnglishTitle
            className='asca-contest__en'
            text={language === 'en' ? undefined : contestTitle('en')}
          />
          <dl className='asca-contest__dates'>
            {phase === 'entry' && (
              <div>
                <dt>{t('homeContestDeadline')}</dt>
                <dd>{deadline}</dd>
              </div>
            )}
            <div>
              <dt>{t('homeContestPeriod')}</dt>
              <dd>{period}</dd>
            </div>
          </dl>
          <div className='asca-contest__cta'>
            <Link href={localized('/contests/23')} className='asca-btn asca-btn--on-ink'>
              {t('homeContestDetails')} <ArrowUpRight aria-hidden='true' />
            </Link>
            <Link
              href={localized('/contests#contest-flipbook')}
              className='asca-btn asca-btn--link'
            >
              {t('homeContestGuide')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
