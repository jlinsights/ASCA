'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { LayoutFooter } from '@/components/layout/layout-footer'
import { PageHero } from '@/components/layout/page-hero'
import { PAGE_HERO_MARKS } from '@/components/layout/page-hero-marks'
import { SectionQuickLinks } from '@/components/layout/section-quick-links'
import { SeokyeongCatalogFlipbook } from '@/components/exhibitions/seokyeong-catalog-flipbook'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { englishSubtitle } from '@/lib/utils/english-subtitle'
import { historyEvents } from '@/app/history/_data/history-events'
import { historyEnglishTitle, localizeHistoryEvent } from '@/app/history/_data/history-i18n'
import { EXHIBITION_POSTERS } from '../../_data/exhibition-listings'
import type { RecordWork } from '../_data/load-record-works'
import {
  RECORD_FLIPBOOK_CATALOGS,
  RECORD_PAMPHLETS,
  RECORD_POSTER_SIZES,
} from '../_data/record-materials'
import { CatalogGuide } from './catalog-guide'
import styles from './record.module.css'

interface Props {
  recordId: string
  works: RecordWork[]
}

/** 회차 기록 한 장 — 연혁에 적힌 것과 사이트에 실제로 있는 자료만. 모르는 값은 '확인 필요' */
export function ExhibitionRecordDetail({ recordId, works }: Props) {
  const { t, language } = useLanguage()
  const localHref = useLocalizedHref()
  const source = historyEvents.find(event => event.id === recordId)
  if (!source) return null
  const event = localizeHistoryEvent(source, language)
  const titleEn = englishSubtitle(historyEnglishTitle(source), event)
  const posterSrc = EXHIBITION_POSTERS[recordId]
  const posterSize = posterSrc ? RECORD_POSTER_SIZES[posterSrc] : undefined
  const pamphlets = RECORD_PAMPHLETS[recordId] ?? []
  const hasFlipbook = RECORD_FLIPBOOK_CATALOGS.has(recordId)
  const unverified = <span className={styles.unverified}>{t('exRecordUnverified')}</span>
  const english = language === 'en'

  return (
    <div className={styles.root}>
      <PageHero
        {...PAGE_HERO_MARKS.exhibitionsPast}
        tier='band'
        title={event.title}
        titleEn={titleEn}
        lede={event.subtitle}
        crumbs={[
          { label: t('exPastTitle'), href: localHref('/exhibitions/past') },
          { label: t('exRecordEyebrow') },
        ]}
      />
      <div className={styles.frame}>
        <dl className={styles.facts}>
          <div>
            <dt>{t('exRecordPeriod')}</dt>
            <dd>{source.date ? event.date : unverified}</dd>
          </div>
          <div>
            <dt>{t('exRecordVenue')}</dt>
            <dd>{source.venue ? event.venue : unverified}</dd>
          </div>
        </dl>

        <section className={styles.section} aria-labelledby='record-materials-title'>
          <h2 id='record-materials-title'>{t('exRecordMaterials')}</h2>
          {posterSrc && posterSize ? (
            <div className={styles.materials}>
              <figure>
                <Image
                  src={posterSrc}
                  alt={t('exRecordPosterAlt').replace('{title}', event.title)}
                  width={posterSize.width}
                  height={posterSize.height}
                  sizes='(max-width: 800px) 100vw, 360px'
                  priority
                />
              </figure>
              {pamphlets.length > 0 && (
                <div className={styles.pamphlets}>
                  {pamphlets.map(image => (
                    <figure key={image.src}>
                      <Image
                        src={image.src}
                        alt={t('exRecordPamphletAlt').replace('{title}', event.title)}
                        width={image.width}
                        height={image.height}
                        sizes='(max-width: 800px) 100vw, 900px'
                      />
                    </figure>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className={styles.note}>{t('exRecordMaterialsEmpty')}</p>
          )}
        </section>

        <section className={styles.section} aria-labelledby='record-catalog-title'>
          <h2 id='record-catalog-title'>{t('exRecordCatalog')}</h2>
          {hasFlipbook ? (
            <SeokyeongCatalogFlipbook />
          ) : (
            <p className={styles.note}>{t('exRecordCatalogUnverified')}</p>
          )}
        </section>

        {works.length > 0 && (
          <section className={styles.section} aria-labelledby='record-works-title'>
            <p className={styles.eyebrow}>
              {t('exRecordWorksCount').replace('{n}', String(works.length))}
            </p>
            <h2 id='record-works-title'>{t('exRecordWorks')}</h2>
            <p className={styles.note}>{t('exRecordWorksNote')}</p>
            <ul className={styles.works}>
              {works.map(work => (
                <li key={work.id}>
                  <Link href={`/artworks/${work.id}`}>
                    <strong>{(english && work.titleEn) || work.title}</strong>
                    {(work.artistName || work.artistNameEn) && (
                      <span>{(english && work.artistNameEn) || work.artistName}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <CatalogGuide />

        <ul className={styles.links}>
          <li>
            <Link href={localHref('/exhibitions/past')}>
              {t('exRecordBack')}
              <ArrowUpRight aria-hidden='true' />
            </Link>
          </li>
          <li>
            <Link href={localHref('/history')}>
              {t('exSeeHistory')}
              <ArrowUpRight aria-hidden='true' />
            </Link>
          </li>
        </ul>
      </div>
      <SectionQuickLinks current='/exhibitions' />
      <LayoutFooter />
    </div>
  )
}
