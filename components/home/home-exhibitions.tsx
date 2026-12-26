'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { historyEnglishTitle, localizeHistoryEvent } from '@/app/history/_data/history-i18n'
import { EXHIBITION_RECORDS_BASE_PATH, exhibitionRecordHref } from '@/lib/exhibitions/record-ids'
import { EnglishTitle, englishSubtitle } from '@/components/brand/english-title'
import { isEnglishText } from '@/lib/utils/english-subtitle'
import type { PosterExhibition } from './home-posters'
import { HomeSectionHead } from './home-section-head'

/** 한 번 누를 때 넘기는 폭 — 보던 카드 하나는 남겨 이어 읽게 한다 */
const PAGE_RATIO = 0.8

/** 가로로 넘기는 목록의 양 끝 상태. 스크롤 자체는 브라우저 기능(손가락·휠·화살표 키)에 맡긴다 */
function useTrack() {
  const ref = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  const update = useCallback(() => {
    const track = ref.current
    if (!track) return
    const start = track.scrollLeft <= 1
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1
    setEdge(prev => (prev.start === start && prev.end === end ? prev : { start, end }))
  }, [])

  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [update])

  const page = (direction: 1 | -1) => {
    const track = ref.current
    track?.scrollBy({ left: direction * track.clientWidth * PAGE_RATIO })
  }

  return { ref, edge, update, page }
}

export function HomeExhibitions({ exhibitions }: { exhibitions: readonly PosterExhibition[] }) {
  const { language, t } = useLanguage()
  const localized = useLocalizedHref()
  const { ref, edge, update, page } = useTrack()
  if (exhibitions.length === 0) return null

  return (
    <section id='exhibitions' className='asca-ink asca-archive' aria-labelledby='asca-ex-title'>
      <div className='asca-archive__head'>
        <HomeSectionHead
          id='asca-ex-title'
          eyebrow={t('homeExhibitionsEyebrow')}
          tc='展覽'
          title={t('homeExhibitionsTitle')}
          more={{
            label: t('homeExhibitionsMore'),
            href: localized(EXHIBITION_RECORDS_BASE_PATH),
          }}
        />
        <div className='asca-archive__nav'>
          <button
            type='button'
            onClick={() => page(-1)}
            disabled={edge.start}
            aria-label={t('homeExhibitionsPrev')}
          >
            <ArrowLeft aria-hidden='true' />
          </button>
          <button
            type='button'
            onClick={() => page(1)}
            disabled={edge.end}
            aria-label={t('homeExhibitionsNext')}
          >
            <ArrowRight aria-hidden='true' />
          </button>
        </div>
      </div>
      <ul
        ref={ref}
        className='asca-archive__track'
        aria-label={t('homeExhibitionsTitle')}
        onScroll={update}
      >
        {exhibitions.map(({ event, poster }) => {
          const ex = localizeHistoryEvent(event, language)
          // 협회가 정한 영어 부제가 있으면(2026 서경전) 번역 제목 대신 그 표기를 쓴다
          const titleEn =
            language !== 'en' && isEnglishText(ex.subtitle)
              ? ex.subtitle
              : englishSubtitle(historyEnglishTitle(event), { title: ex.title })
          return (
            <li key={event.id} className='asca-poster'>
              {/* 카드에는 제목·날짜·영문 부제만 둔다 — 설명·장소·배지는 회차 기록 페이지에 있다 */}
              <Link href={localized(exhibitionRecordHref(event.id))}>
                <Image
                  src={poster.src}
                  width={poster.width}
                  height={poster.height}
                  alt=''
                  sizes='320px'
                />
                <div className='asca-poster__text'>
                  <h3>{ex.title}</h3>
                  <p className='asca-poster__date'>{ex.date ?? ex.year}</p>
                  <EnglishTitle text={titleEn} />
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
