// 회차별 전시 기록 페이지(/exhibitions/past/<연혁 id>) 목록.
// 언어 주소 판별(proxy)에서도 읽으므로 React·아이콘을 끌어오는 연혁 데이터(history-events.ts)를 import 하지 않는다.
// 연혁의 전시(type 'exhibition') id 와 같아야 한다 — 테스트가 두 목록을 맞춰 본다.
// 이 id 는 공개 주소다. 한 번 실은 id 는 바꾸거나 지우지 않는다.

export const EXHIBITION_RECORDS_BASE_PATH = '/exhibitions/past'

export const EXHIBITION_RECORD_IDS = [
  '2026-4',
  '2025-6',
  '2024-9',
  '2023-5',
  '2022-7',
  '2021-7',
  '2020-10',
  '2019-7',
  '2018-7',
  '2017-7',
  '2016-12',
  '2016-7',
  '2015-7',
  '2014-7',
  '2013-7',
  '2012-7',
  '2012-4',
  '2011-7',
  '2010-11',
  '2010-7',
  '2009-7',
  '2008-7',
  '2007-7',
  '2006-7',
  '2005-7',
  '2001-4',
  '1998-10',
  '1998-5',
  '1997-9',
] as const

const RECORD_SET: ReadonlySet<string> = new Set(EXHIBITION_RECORD_IDS)

export function hasExhibitionRecord(id: string): boolean {
  return RECORD_SET.has(id)
}

export function exhibitionRecordHref(id: string): string {
  return `${EXHIBITION_RECORDS_BASE_PATH}/${id}`
}

export function exhibitionRecordPaths(): string[] {
  return EXHIBITION_RECORD_IDS.map(exhibitionRecordHref)
}
