/**
 * 2027 하반기 교류 기행 — 회원 의견 조사 (Tally 2jrbDe).
 * 홈 '주요 소식'과 문화교류 페이지가 함께 쓴다. 마감은 Tally 양식의 마감 설정과 같게 둔다.
 */
export const EXCHANGE_TRIP_SURVEY = {
  formId: '2jrbDe',
  anchor: 'exchange-survey',
  href: '/programs/cultural-exchange#exchange-survey',
  /** 마감 2027-02-15 23:59(KST)이 지난 첫 시각 — 이때부터 두 곳 모두 내린다 */
  closesAt: '2027-02-16T00:00:00+09:00',
} as const

/** 의견을 아직 받는지 */
export function isExchangeTripSurveyOpen(now: Date = new Date()): boolean {
  return now.getTime() < new Date(EXCHANGE_TRIP_SURVEY.closesAt).getTime()
}
