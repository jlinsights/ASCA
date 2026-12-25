import { Fragment, type ReactNode } from 'react'
import { AscaAbbr } from './asca-abbr'

const ASCA = /\bASCA\b/g
// "The Asian Society of Calligraphic Arts (ASCA)" — 정식 명칭이 바로 앞에 있으면 말풍선을 달지 않는다
const AFTER_FULL_NAME = /Calligraphic Arts \($/

/**
 * 본문 글에서 약칭 "ASCA" 를 정식 명칭 말풍선(AscaAbbr)으로 감싼다.
 * 문자열이 아닌 값(이미 만든 JSX 등)은 그대로 돌려준다. 바꿀 곳이 없으면 원래 문자열을 돌려준다.
 */
export function withAscaAbbr(text: ReactNode): ReactNode {
  if (typeof text !== 'string') return text
  const parts: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(ASCA)) {
    const index = match.index ?? 0
    if (AFTER_FULL_NAME.test(text.slice(0, index))) continue
    parts.push(text.slice(last, index), <AscaAbbr key={index} />)
    last = index + match[0].length
  }
  if (parts.length === 0) return text
  parts.push(text.slice(last))
  return <Fragment>{parts}</Fragment>
}
