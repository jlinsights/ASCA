'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import {
  CALENDAR_2027,
  isCalendarEventOpen,
} from '@/app/events/calendar-2027/_components/calendar-2027-data'
import styles from './home-promotions.module.css'

// 각 안내서의 기존 번역과 전용 페이지를 재사용한다. 공모전은 HomeContest 섹션이 맡는다.
// 기한이 있는 안내(until)는 그 시각이 지나면 내린다 — 캘린더 행사는 신청 마감 2026-12-15 18:00
const promotions = [
  { id: 'calendar', prefix: 'calendarFlipbook', href: CALENDAR_2027.path },
  {
    id: 'taiwan',
    prefix: 'taiwanTripFlipbook',
    href: '/programs/cultural-exchange#taiwan-trip-flipbook',
  },
] as const

const copy = {
  ko: {
    title: '주요 소식',
    calendar: '증정 행사 안내 보기',
    taiwan: '기행 안내서 보기',
  },
  en: {
    title: 'In the spotlight',
    calendar: 'See the calendar gift event',
    taiwan: 'Explore the trip guide',
  },
  ja: {
    title: '注目のお知らせ',
    calendar: 'カレンダー贈呈の案内を見る',
    taiwan: '紀行案内を見る',
  },
  zh: {
    title: '焦點消息',
    calendar: '查看月曆贈送活動',
    taiwan: '查看紀行指南',
  },
} as const

export function HomePromotions() {
  const { t, language } = useLanguage()
  const visible = promotions.filter(
    promotion => promotion.id !== 'calendar' || isCalendarEventOpen()
  )
  return (
    <section className={styles.panel} aria-labelledby='home-promotions-title'>
      <h2 id='home-promotions-title' className={styles.heading}>
        {copy[language].title}
      </h2>
      {visible.map((promotion, index) => (
        <Link
          key={promotion.id}
          href={promotion.href}
          className={`${styles.card} ${index === 0 ? styles.primary : styles.secondary}`}
        >
          <span className={styles.category}>{t(`${promotion.prefix}Eyebrow`)}</span>
          <h3 className={styles.title}>{t(`${promotion.prefix}Title`)}</h3>
          <p className={styles.description}>{t(`${promotion.prefix}Lede`)}</p>
          <span className={styles.action}>
            {copy[language][promotion.id]} <ArrowUpRight aria-hidden='true' />
          </span>
        </Link>
      ))}
    </section>
  )
}
