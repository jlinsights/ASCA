'use client'

import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'

/** 협회 원화 온라인 납부 페이지 (donus) — 출품료·표구비·회비를 원화로 낸다. 화면은 한국어 전용 (2026-12-20) */
export const KRW_PAY_URL = 'https://secure.donus.org/orientalcalligraphy/pay'

interface KrwPayCopy {
  label: string
  pre: string
  link: string
  post: string
  newTab: string
}

export const KRW_PAY_COPY: Record<Language, KrwPayCopy> = {
  ko: {
    label: '원화 온라인 납부',
    pre: '국내 거주 작가나 원화 납부를 원하시는 분은 ',
    link: '협회 납부 페이지',
    post: '에서도 출품료를 낼 수 있습니다. (한국어 전용)',
    newTab: '새 창에서 열림',
  },
  en: {
    label: 'Paying in Korean won',
    pre: 'Artists living in Korea, or anyone who prefers to pay in KRW, can also pay the entry fee on the ',
    link: "Society's payment page",
    post: ' (in Korean only).',
    newTab: 'opens in a new tab',
  },
  ja: {
    label: 'ウォンでのオンライン納付',
    pre: '韓国在住の方、またはウォンでの納付をご希望の方は、',
    link: '協会の納付ページ',
    post: 'からも出品料をお支払いいただけます（韓国語のみ）。',
    newTab: '新しいタブで開きます',
  },
  zh: {
    label: '以韓元線上繳費',
    pre: '居住於韓國的作家，或希望以韓元繳費者，亦可透過',
    link: '協會繳費頁面',
    post: '繳納參展費（僅韓文）。',
    newTab: '在新分頁開啟',
  },
}

/** 국내 출품료 안내 바로 아래 — 원화 온라인 납부 링크 */
export function KrwPayNote() {
  const { language } = useLanguage()
  const copy = KRW_PAY_COPY[language]
  return (
    <p className='asca-apply__note asca-apply__krw-pay'>
      <strong>{copy.label}</strong> · {copy.pre}
      <a href={KRW_PAY_URL} target='_blank' rel='noopener noreferrer'>
        {copy.link}
        <span className='sr-only'> ({copy.newTab})</span>
      </a>
      {copy.post}
    </p>
  )
}
