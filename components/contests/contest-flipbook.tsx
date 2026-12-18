'use client'

import { FLIPHTML5_ORIGIN, FlipbookEmbed } from '@/components/flipbook/flipbook-embed'
import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'

/**
 * 제23회 공모요강 플립북 — 언어별 FlipHTML5 책.
 * 영·일·중 책이 올라오면 그 언어 키에 주소를 더한다(FLIPHTML5_ORIGIN 아래여야 CSP 를 통과한다).
 * 주소가 없는 언어는 한국어 책을 보여 준다.
 */
export const CONTEST_FLIPBOOK_URLS: { ko: string } & Partial<Record<Language, string>> = {
  ko: `${FLIPHTML5_ORIGIN}/orientalcalligraphy/ulsw/`,
  en: `${FLIPHTML5_ORIGIN}/orientalcalligraphy/asca-23rd-call-for-entries-en/`,
  ja: `${FLIPHTML5_ORIGIN}/orientalcalligraphy/asca-23rd-call-for-entries-ja/`,
  zh: `${FLIPHTML5_ORIGIN}/orientalcalligraphy/asca-23rd-call-for-entries-zh/`,
}

/** 한국어 공모요강 플립북 */
export const CONTEST_FLIPBOOK_URL = CONTEST_FLIPBOOK_URLS.ko

export function contestFlipbookUrl(language: Language): string {
  return CONTEST_FLIPBOOK_URLS[language] ?? CONTEST_FLIPBOOK_URLS.ko
}

export function ContestFlipbook() {
  const { language } = useLanguage()
  return (
    <FlipbookEmbed
      id='contest-flipbook'
      url={contestFlipbookUrl(language)}
      keyPrefix='contestFlipbook'
    />
  )
}
