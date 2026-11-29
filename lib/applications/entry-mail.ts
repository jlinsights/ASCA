import { CONTEST_23, koDate } from '@/app/contests/_components/contest-23-data'
import { OTHER_SIZE, entryFee, mountsOwnWork, type EntryApplication } from './entry-form'
import { LANGUAGE_NAME, buildSummary, kst, type MailContent } from './mail'

export interface EntryReceipt {
  applicationId: string
  receivedAt: Date
}

const won = (amount: number) => `${amount.toLocaleString('ko-KR')}원`

/** 출품료 어림값 한 줄 — 공모작가처럼 표에 없는 구분은 사무국 확인으로 적는다 */
export function feeLine(grade: string, count: number): string {
  const fee = entryFee(grade, count)
  return fee === null
    ? `출품료 표에 없는 구분(${grade}) — 비회원 출품료는 공모요강을 따름. 사무국이 금액을 확인해 안내`
    : `${won(fee)} (${grade} · ${count}점, 회원 및 회비 규정 제6조 기준 어림값. 표구비·도록비 별도)`
}

/** 출품원서 요약 — 보기 값은 한국어 원문 그대로, 작품마다 한 칸 */
export function entrySummary(app: EntryApplication, ctx: EntryReceipt): MailContent {
  const works = app.works.map((work, i) => ({
    title: `출품 작품 ${i + 1} — ${work.title}`,
    rows: [
      ['출품 부문', work.division],
      ['작품명제', work.title],
      ['서체', work.script],
      ['규격', work.size === OTHER_SIZE ? `${OTHER_SIZE}: ${work.sizeNote}` : work.size],
      ['출처 및 작품 해석', work.source],
    ] as const,
  }))
  const titles = app.works.map(work => work.title)
  return buildSummary({
    form: '대한민국 동양서예대전 온라인 출품원서',
    tag: '출품원서',
    heading: `${app.name}${app.penName ? `(${app.penName})` : ''} 님의 출품원서 — ${app.works.length}점`,
    subjectParts: [app.name, app.divisions.join('·'), `${app.works.length}점`, ctx.applicationId],
    applicantEmail: app.email,
    sections: [
      {
        title: '출품 부문과 구분',
        rows: [
          ['출품 부문', app.divisions.join(', ')],
          ['출품 구분', app.grade],
          ['출품 점수', `${app.works.length}점`],
          [
            '제출 상태',
            mountsOwnWork(app.grade)
              ? '초대작가전 부문 — 직접 표구한 작품도 받음'
              : '배접 후 미표구 (공모요강 — 직접 표구한 작품은 받지 않음)',
          ],
          ['출품료', feeLine(app.grade, app.works.length)],
          [
            '입금 계좌',
            `${CONTEST_23.account.bank} ${CONTEST_23.account.number} ${CONTEST_23.account.holder}`,
          ],
          [
            '작품 반출',
            `${koDate(CONTEST_23.exhibitionEnd)} 철수 시간, 전시장 현장 (공모요강 — 택배 반송 없음)`,
          ],
          ['작품명제 목록', titles.join('\n')],
        ],
      },
      {
        title: '출품인',
        rows: [
          ['성명', app.name],
          ['한자 성명', app.nameHanja],
          ['아호', app.penName],
          ['생년월일', app.birthDate],
          ['연락처', app.phone],
          ['이메일', app.email],
          ['거주 국가', app.country],
          ['주소', app.address],
          ['주요 경력', app.career],
        ],
      },
      ...works,
      {
        title: '접수 정보',
        rows: [
          ['접수 번호', ctx.applicationId],
          ['접수 시각', kst(ctx.receivedAt)],
          ['작성 화면 언어', LANGUAGE_NAME[app.language]],
          ['서약 (임서·창작, 저작권, 전시·촬영·도록 수록, 협회 규정)', '서약함'],
          ['개인정보 수집·이용 동의', '동의함'],
        ],
      },
    ],
  })
}
