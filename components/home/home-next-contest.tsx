'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'
import {
  CONTEST_23,
  contestPhase,
  type ContestPhase,
} from '@/app/contests/_components/contest-23-data'
import { contestDate, editionLabel } from '@/app/contests/_components/contest-i18n'

/** 마감 시각 '18:00' — 요강의 '18:00 도착분'에서 */
const DEADLINE_TIME = /\d{2}:\d{2}/.exec(CONTEST_23.deadlineTime)?.[0] ?? ''

type Phrase = (edition: string, date: (iso: string) => string) => string

// 홈 숫자 줄의 '대전 회차' 밑에 다는 진행 중인 회차 한 줄. 지난 회차 수(연혁 기록)는 바꾸지 않는다.
const COPY: Record<Language, Record<Exclude<ContestPhase, 'closed'>, Phrase>> = {
  ko: {
    entry: (e, d) => `${e} 출품 접수 중 · ${d(CONTEST_23.deadline)} ${DEADLINE_TIME} 마감`,
    judging: (e, d) => `${e} 심사 중 · ${d(CONTEST_23.exhibitionStart)} 개막`,
    exhibition: (e, d) => `${e} 전시 중 · ${d(CONTEST_23.exhibitionEnd)}까지`,
  },
  en: {
    entry: (e, d) =>
      `${e} edition open for entries · closes ${d(CONTEST_23.deadline)}, ${DEADLINE_TIME} KST`,
    judging: (e, d) => `${e} edition in judging · opens ${d(CONTEST_23.exhibitionStart)}`,
    exhibition: (e, d) => `${e} edition on view · until ${d(CONTEST_23.exhibitionEnd)}`,
  },
  ja: {
    entry: (e, d) => `${e} 出品受付中 · ${d(CONTEST_23.deadline)} ${DEADLINE_TIME}締切`,
    judging: (e, d) => `${e} 審査中 · ${d(CONTEST_23.exhibitionStart)}開幕`,
    exhibition: (e, d) => `${e} 展示中 · ${d(CONTEST_23.exhibitionEnd)}まで`,
  },
  zh: {
    entry: (e, d) => `${e} 徵件中 · ${d(CONTEST_23.deadline)} ${DEADLINE_TIME}截止`,
    judging: (e, d) => `${e} 評審中 · ${d(CONTEST_23.exhibitionStart)}開幕`,
    exhibition: (e, d) => `${e} 展出中 · 至${d(CONTEST_23.exhibitionEnd)}`,
  },
}

/**
 * 홈은 한 시간마다 다시 만들어진다 — 마감 18:00 직후에도 묵은 '접수 중'이 남지 않게
 * 브라우저에서 열릴 때 지금 시각으로 단계를 다시 계산한다(처음 그림은 서버 값과 같게).
 */
export function HomeNextContest({ initialPhase }: { initialPhase: ContestPhase }) {
  const { language } = useLanguage()
  const [phase, setPhase] = useState(initialPhase)
  useEffect(() => {
    setPhase(contestPhase(new Date()))
  }, [])
  if (phase === 'closed') return null
  const text = COPY[language][phase](editionLabel(CONTEST_23.edition, language), iso =>
    contestDate(iso, language)
  )
  return (
    <dd className='asca-hero__stat-next'>
      <Link href='/contests/23' className='asca-hero__next'>
        {text}
      </Link>
    </dd>
  )
}
