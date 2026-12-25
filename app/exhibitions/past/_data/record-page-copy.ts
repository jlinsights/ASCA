import type { Language } from '@/lib/i18n/types'
import type { PageCopy } from '@/lib/seo/localized-page-copy'
import en from '@/lib/i18n/locales/en/exhibitions'
import ja from '@/lib/i18n/locales/ja/exhibitions'
import ko from '@/lib/i18n/locales/ko/exhibitions'
import zh from '@/lib/i18n/locales/zh/exhibitions'
import { historyEvents } from '@/app/history/_data/history-events'
import { historyEnglishTitle, localizeHistoryEvent } from '@/app/history/_data/history-i18n'

const DICTS: Record<Language, Record<string, string>> = { ko, en, ja, zh }

/** 회차 기록 페이지의 언어별 제목·설명. 연혁에 없는 id 면 undefined */
export function recordPageCopy(recordId: string, language: Language): PageCopy | undefined {
  const source = historyEvents.find(event => event.id === recordId && event.type === 'exhibition')
  if (!source) return undefined
  const event = localizeHistoryEvent(source, language)
  const title = (language === 'en' && historyEnglishTitle(source)) || event.title
  const description = DICTS[language].exRecordMetaDesc!.replace('{title}', title)
  return { title, description }
}
