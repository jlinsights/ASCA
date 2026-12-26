'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import type { HomeStats } from './home-data'
import { HomePromotions } from './home-promotions'

// 교류국 수는 연혁 원문(1997년 韓·中·日 書藝文化交流聯合會展)에 근거한다.
const EXCHANGE_NATIONS = { count: 3, tc: '韓 · 中 · 日' } as const

/** 협회 소개 — 세로쓰기 표어, 설명, 두 행동, 주요 소식, 기록에서 센 숫자 */
export function HomeIntro({ stats }: { stats: HomeStats }) {
  const { t, language } = useLanguage()
  // 영어는 서수 접미사가 숫자마다 달라 단위를 붙이지 않는다(라벨이 'Editions of …').
  const editionUnit = language === 'en' ? '' : t('homeStatEditionUnit')

  return (
    <section id='about' className='asca-intro' aria-labelledby='asca-intro-title'>
      <div className='asca-intro__frame'>
        {/* 세로쓰기는 표어에만 — 휴대전화에서는 가로로 눕힌다 */}
        <h2 id='asca-intro-title' className='asca-motto' lang='zh-Hant'>
          <span>法古創新</span> <span>人書俱老</span>
        </h2>
        <div className='asca-intro__copy'>
          <p className='asca-eyebrow'>{t('homeHeroEyebrow')}</p>
          {/* 번체에서는 표어가 이미 원문이라 풀이를 두지 않는다 */}
          {language !== 'zh' && <p className='asca-intro__gloss'>{t('homeHeroGloss')}</p>}
          <p className='asca-intro__lede'>{t('homeHeroLede')}</p>
          <div className='asca-intro__cta'>
            {/* 첫 방문자의 두 행동 — 문의를 시작하거나, 작품부터 둘러본다 (2026-11-01) */}
            <Link href='/contact#inquiry' className='asca-btn asca-btn--primary'>
              {t('homeHeroInquiry')} <ArrowUpRight aria-hidden='true' />
            </Link>
            <Link href='/artworks' className='asca-btn asca-btn--link'>
              {t('homeHeroBrowse')}
            </Link>
          </div>
        </div>
        <HomePromotions />
      </div>

      <dl className='asca-ledger'>
        <div className='asca-ledger__stat'>
          <dt>{t('homeStatSince')}</dt>
          <dd>{stats.sinceYear}</dd>
        </div>
        {stats.grandExhibitionEdition !== null && (
          <div className='asca-ledger__stat'>
            <dt>{t('homeStatEdition')}</dt>
            <dd>
              {stats.grandExhibitionEdition}
              {editionUnit && <em>{editionUnit}</em>}
            </dd>
          </div>
        )}
        <div className='asca-ledger__stat'>
          <dt>{t('homeStatExhibitions')}</dt>
          <dd>{stats.exhibitionCount}</dd>
        </div>
        <div className='asca-ledger__stat'>
          <dt>
            {t('homeStatCountries')} · <span lang='zh-Hant'>{EXCHANGE_NATIONS.tc}</span>
          </dt>
          <dd>{EXCHANGE_NATIONS.count}</dd>
        </div>
      </dl>
    </section>
  )
}
