/** 이미 영어로 적힌 부제(예: 'New Horizons in East Asian Calligraphy')면 영문 부제를 또 달지 않는다 */
const LATIN_ONLY = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}]+$/u

export const isEnglishText = (text: string | undefined): text is string =>
  text !== undefined && LATIN_ONLY.test(text.trim())

/**
 * 제목 아래에 달 영문 부제를 고른다 — 영어 표기가 없거나, 화면 제목이 이미 그 영어이거나,
 * 부제가 이미 영어면 달지 않는다(같은 말을 두 번 보이지 않게).
 */
export function englishSubtitle(
  english: string | undefined,
  shown: { title: string; subtitle?: string }
): string | undefined {
  const text = english?.trim()
  if (!text) return undefined
  if (text === shown.title.trim()) return undefined
  if (isEnglishText(shown.subtitle)) return undefined
  return text
}
