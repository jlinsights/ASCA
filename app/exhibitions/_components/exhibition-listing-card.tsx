'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { EnglishTitle } from '@/components/brand/english-title'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import type { ExhibitionListing } from '../_data/exhibition-listings'
import styles from './exhibition-records.module.css'

/** 한글 덩어리(띄어쓰기 포함) — 한자 이름이 없는 작가는 다른 언어 화면에서도 한글로 쓴다 */
const HANGUL_RUN = /([가-힣]+(?:\s+[가-힣]+)*)/

/** 다른 언어 화면에 남긴 한글 이름은 lang="ko" 로 밝혀 화면 읽기 프로그램이 한국어로 읽게 한다 */
function markHangul(text: string, language: string) {
  if (language === 'ko') return text
  return text.split(HANGUL_RUN).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} lang='ko'>
        {part}
      </span>
    ) : (
      part
    )
  )
}

export function ExhibitionListingCard({
  item,
  featured = false,
  tile = false,
}: {
  item: ExhibitionListing
  featured?: boolean
  /** 나란히 놓는 같은 크기 카드 — 포스터 위, 글 아래 */
  tile?: boolean
}) {
  const { t, language } = useLanguage()
  const localHref = useLocalizedHref()
  const title = (
    <>
      {item.title}
      {item.href && <ArrowUpRight aria-hidden='true' />}
    </>
  )
  return (
    <article
      // 공지사항·행사의 정회원 전시 줄이 /exhibitions#promotion-… 으로 이 카드에 닿는다
      id={item.source === 'external' ? item.id : undefined}
      className={`${styles.listing} ${featured ? styles.featured : ''} ${tile ? styles.tile : ''}`}
    >
      <div className={styles.poster}>
        {item.poster ? (
          <Image
            src={item.poster}
            alt={t('exPosterAlt').replace('{title}', item.title)}
            fill
            sizes={
              tile
                ? '(max-width: 800px) 90vw, 560px'
                : featured
                  ? '(max-width: 700px) 80vw, 340px'
                  : '(max-width: 700px) 104px, 150px'
            }
            className={styles.posterImage}
            priority={featured || tile}
          />
        ) : (
          <div className={styles.posterType} aria-hidden='true'>
            <span>展</span>
            <small>{item.year}</small>
          </div>
        )}
      </div>
      <div className={styles.listingBody}>
        <div className={styles.badges}>
          <span className={styles.source}>
            {t(item.source === 'external' ? 'exSourceExternal' : 'exSourceAssociation')}
          </span>
          <span>{t(`exStatus${item.status[0]!.toUpperCase()}${item.status.slice(1)}`)}</span>
          {item.paidPromotion && <span className={styles.paid}>{t('exPaidPromotion')}</span>}
        </div>
        <h3>{item.href ? <Link href={localHref(item.href)}>{title}</Link> : title}</h3>
        <EnglishTitle text={item.titleEn} />
        {item.subtitle && <p className={styles.subtitle}>{item.subtitle}</p>}
        <dl className={styles.details}>
          <div>
            <dt>
              <CalendarDays aria-hidden='true' />
              <span className='sr-only'>{t('exDateLabel')}</span>
            </dt>
            <dd>{item.date}</dd>
          </div>
          {item.venue && (
            <div>
              <dt>
                <MapPin aria-hidden='true' />
                <span className='sr-only'>{t('exVenueLabel')}</span>
              </dt>
              <dd>{item.venue}</dd>
            </div>
          )}
          {item.organizer && (
            <div>
              <dt>{t('exOrganizerLabel')}</dt>
              <dd>{item.organizer}</dd>
            </div>
          )}
          {item.participants && (
            <div>
              <dt>{t('exParticipantsLabel')}</dt>
              <dd>{markHangul(item.participants, language)}</dd>
            </div>
          )}
        </dl>
        {item.href && (
          <Link href={localHref(item.href)} className={styles.textLink}>
            {t('exVisitDetails')}
            <ArrowUpRight aria-hidden='true' />
            <span className='sr-only'> — {item.title}</span>
          </Link>
        )}
      </div>
    </article>
  )
}
