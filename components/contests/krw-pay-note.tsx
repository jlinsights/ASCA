'use client'

import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'
import './pay-notes.css'

/** 협회 원화 온라인 납부 페이지 (donus) — 출품료·표구비·회비를 원화로 낸다. 화면은 한국어 전용 (2026-12-20) */
export const KRW_PAY_URL = 'https://secure.donus.org/orientalcalligraphy/pay'

interface KrwPayCopy {
  label: string
  body: string
  /** 납부 페이지로 가는 버튼 글자 */
  cta: string
  newTab: string
}

export const KRW_PAY_COPY: Record<Language, KrwPayCopy> = {
  ko: {
    label: '원화 온라인 납부',
    body: '국내 거주 작가나 원화 납부를 원하시는 분은 협회 납부 페이지에서도 출품료를 낼 수 있습니다. 납부 페이지는 한국어로만 제공됩니다.',
    cta: '원화 납부 페이지 열기',
    newTab: '새 창에서 열림',
  },
  en: {
    label: 'Paying in Korean won',
    body: "Artists living in Korea, or anyone who prefers to pay in KRW, can also pay the entry fee on the Society's payment page. The payment page is in Korean only.",
    cta: 'Open the KRW payment page',
    newTab: 'opens in a new tab',
  },
  ja: {
    label: 'ウォンでのオンライン納付',
    body: '韓国在住の方、またはウォンでの納付をご希望の方は、協会の納付ページからも出品料をお支払いいただけます。納付ページは韓国語のみです。',
    cta: 'ウォン納付ページを開く',
    newTab: '新しいタブで開きます',
  },
  zh: {
    label: '以韓元線上繳費',
    body: '居住於韓國的作家，或希望以韓元繳費者，亦可透過協會繳費頁面繳納參展費。繳費頁面僅提供韓文。',
    cta: '開啟韓元繳費頁面',
    newTab: '在新分頁開啟',
  },
}

/**
 * 국내 출품료 안내 바로 아래 — 원화 온라인 납부 상자.
 * 문장 속 링크로 두었더니 밑줄이 없어 링크로 보이지 않았다 → 상자 오른쪽(좁은 화면은 아래)에 버튼으로 둔다.
 */
export function KrwPayNote() {
  const { language } = useLanguage()
  const copy = KRW_PAY_COPY[language]
  return (
    <div className='asca-apply__krw-pay'>
      <div>
        <p className='asca-apply__krw-pay-title'>{copy.label}</p>
        <p className='asca-apply__krw-pay-body'>{copy.body}</p>
      </div>
      <a
        className='asca-apply__krw-pay-btn'
        href={KRW_PAY_URL}
        target='_blank'
        rel='noopener noreferrer'
      >
        {copy.cta}
        <ArrowUpRight aria-hidden='true' />
        <span className='sr-only'> ({copy.newTab})</span>
      </a>
    </div>
  )
}
