import type { CommissioningApplication } from './commissioning-form'
import { LANGUAGE_NAME, buildSummary, kst, type MailContent } from './mail'
import type { ReceiptContext } from './recommended-mail'

/** 위원 위촉 지원 요약 — 보기 값은 한국어 원문 그대로 */
export function commissioningSummary(
  app: CommissioningApplication,
  ctx: ReceiptContext
): MailContent {
  const attachment = !app.attachmentPath
    ? undefined
    : ctx.fileUrl
      ? `${app.attachmentName} — 아래 버튼(${ctx.fileDays}일 동안 유효). 기한이 지나면 Supabase Storage 의 application-files/${app.attachmentPath} 에서 새 링크를 만듭니다`
      : `${app.attachmentName} — 링크를 만들지 못했습니다. Supabase Storage 경로: application-files/${app.attachmentPath}`
  return buildSummary({
    form: '대한민국 동양서예대전 위원 위촉 지원',
    tag: '위원 위촉 지원',
    heading: `${app.name} 님의 ${app.roles.join('·')} 지원`,
    subjectParts: [app.name, app.roles.join('·'), ctx.applicationId],
    applicantEmail: app.email,
    link: ctx.fileUrl ? { label: '경력 증빙 PDF 내려받기', url: ctx.fileUrl } : undefined,
    sections: [
      {
        title: '지원 내용',
        rows: [
          ['지원 위원', app.roles.join(', ')],
          ['해당 자격', app.qualifications.join('\n')],
          ['구분 (회원·작가·임원)', app.affiliations.join(', ')],
        ],
      },
      {
        title: '지원인',
        rows: [
          ['성명', app.name],
          ['한자 성명', app.nameHanja],
          ['영문 이름', app.nameEn],
          ['아호', app.penName],
          ['이메일', app.email],
          ['연락처', app.phone],
          ['생년월일', app.birthDate],
          ['거주 국가', app.country],
          ['주소', app.address],
        ],
      },
      {
        title: '경력과 추천',
        rows: [
          ['현직 (직장명·직책)', app.position],
          ['약력 (입상 및 주요 경력)', app.career],
          ['홈페이지·SNS', app.website],
          ['추천인 이름', app.recommenderName],
          ['추천인 협회 직위', app.recommenderTitle],
          ['경력 증빙 자료', attachment],
        ],
      },
      {
        title: '접수 정보',
        rows: [
          ['접수 번호', ctx.applicationId],
          ['접수 시각', kst(ctx.receivedAt)],
          ['작성 화면 언어', LANGUAGE_NAME[app.language]],
          ['정관·규약 준수 서약', '서약함'],
          ['개인정보 수집·이용 동의', '동의함'],
        ],
      },
    ],
  })
}
