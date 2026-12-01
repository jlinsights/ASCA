import type { RecommendedApplication } from './recommended-form'
import { LANGUAGE_NAME, buildSummary, kst, type MailContent } from './mail'

/** 추천·초대작가 신청 요약 — 보기 값은 한국어 원문 그대로 */

export interface ReceiptContext {
  applicationId: string
  receivedAt: Date
  /** 첨부 PDF 다운로드 링크(기간 한정). 만들지 못했으면 null */
  fileUrl: string | null
  fileDays: number
}

export function recommendedSummary(app: RecommendedApplication, ctx: ReceiptContext): MailContent {
  const portfolio = ctx.fileUrl
    ? `${app.portfolioName} — 아래 버튼(${ctx.fileDays}일 동안 유효). 기한이 지나면 Supabase Storage 의 application-files/${app.portfolioPath} 에서 새 링크를 만듭니다`
    : `${app.portfolioName} — 링크를 만들지 못했습니다. Supabase Storage 경로: application-files/${app.portfolioPath}`
  return buildSummary({
    form: '추천·초대작가 온라인 신청',
    tag: '추천·초대작가 신청',
    heading: `${app.name} 님의 ${app.grade} 신청`,
    subjectParts: [app.name, app.grade, app.route, ctx.applicationId],
    applicantEmail: app.email,
    link: ctx.fileUrl ? { label: '포트폴리오 PDF 내려받기', url: ctx.fileUrl } : undefined,
    sections: [
      {
        title: '신청 내용',
        rows: [
          ['신청 자격', app.grade],
          ['신청 유형', app.route],
          ['신청 부문', app.track],
          ['세부 분야', app.genres.join(', ')],
          ['현재 회원 현황', app.membership],
          ['회원 경력·납부 상태', app.memberHistory],
        ],
      },
      {
        title: '신청인',
        rows: [
          ['이름', app.name],
          ['한자 이름', app.nameHanja],
          ['영문 이름', app.nameEn],
          ['아호', app.penName],
          ['이메일', app.email],
          ['전화번호', app.phone],
          ['생년월일', app.birthDate],
          ['거주 국가', app.country],
          ['우편물 받을 주소', app.address],
        ],
      },
      {
        title: '실적과 자료',
        rows: [
          ['수상·출품 실적 및 점수 산정 근거', app.awards],
          ['일반선임 필수 실적', app.route === '일반선임' ? app.requiredRecord : '적용 제외'],
          ['특별선임 신청 사유', app.route === '특별선임' ? app.specialReason : '해당 없음'],
          ['납부 확인정보', app.payment],
          ['대표작 포트폴리오', portfolio],
        ],
      },
      {
        title: '접수 정보',
        rows: [
          ['접수 번호', ctx.applicationId],
          ['접수 시각', kst(ctx.receivedAt)],
          ['작성 화면 언어', LANGUAGE_NAME[app.language]],
          ['개인정보 수집·이용 동의', '동의함'],
        ],
      },
    ],
  })
}
