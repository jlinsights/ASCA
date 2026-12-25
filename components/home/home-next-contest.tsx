'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'
import { CONTEST_23, type ContestPhase } from '@/app/contests/_components/contest-23-data'
import { contestDate, editionLabel } from '@/app/contests/_components/contest-i18n'

type Phrase = (edition: string, date: (iso: string) => string) => string

// 홈 숫자 줄의 '대전 회차' 밑에 다는 진행 중인 회차 한 줄. 지난 회차 수(연혁 기록)는 바꾸지 않는다.
const COPY: Record<Language, Record<Exclude<ContestPhase, 'closed'>, Phrase>> = {
  ko: {
    entry: (e, d) => `${e} 출품 접수 중 · ${d(CONTEST_23.deadline)} 마감`,
    judging: (e, d) => `${e} 심사 중 · ${d(CONTEST_23.exhibitionStart)} 개막`,
    exhibition: (e, d) => `${e} 전시 중 · ${d(CONTEST_23.exhibitionEnd)}까지`,
  },
  en: {
    entry: (e, d) => `${e} edition open for entries · closes ${d(CONTEST_23.deadline)}`,
    judging: (e, d) => `${e} edition in judging · opens ${d(CONTEST_23.exhibitionStart)}`,
    exhibition: (e, d) => `${e} edition on view · until ${d(CONTEST_23.exhibitionEnd)}`,
  },
  ja: {
    entry: (e, d) => `${e} 出品受付中 · ${d(CONTEST_23.deadline)}締切`,
    judging: (e, d) => `${e} 審査中 · ${d(CONTEST_23.exhibitionStart)}開幕`,
    exhibition: (e, d) => `${e} 展示中 · ${d(CONTEST_23.exhibitionEnd)}まで`,
  },
  zh: {
    entry: (e, d) => `${e} 徵件中 · ${d(CONTEST_23.deadline)}截止`,
    judging: (e, d) => `${e} 評審中 · ${d(CONTEST_23.exhibitionStart)}開幕`,
    exhibition: (e, d) => `${e} 展出中 · 至${d(CONTEST_23.exhibitionEnd)}`,
  },
}

export function HomeNextContest({ phase }: { phase: ContestPhase }) {
  const { language } = useLanguage()
  if (phase === 'closed') return null
  const text = COPY[language][phase](editionLabel(CONTEST_23.edition, language), iso =>
    contestDate(iso, language)
  )
  return (
    <Link href='/contests/23' className='asca-hero__next'>
      {text}
    </Link>
  )
}
