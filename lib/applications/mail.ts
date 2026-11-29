/**
 * 온라인 신청서 요약 메일 — 사무국(info@)이 읽는 한국어 요약과 Brevo 발송.
 *
 * - 신청인이 고른 화면 언어와 관계없이 보기 값은 한국어 원문 그대로 싣고, 화면 언어를 따로 적는다.
 * - 사용자 글은 모두 HTML 이스케이프하고, 제목·회신 이름에는 줄바꿈이 들어가지 않게 한다.
 * - 회신 주소는 신청인 이메일이라 사무국이 메일에 바로 답할 수 있다.
 */

export type ApplicantLanguage = 'ko' | 'en' | 'ja' | 'zh'

export const LANGUAGE_NAME: Record<ApplicantLanguage, string> = {
  ko: '한국어',
  en: '영어',
  ja: '일본어',
  zh: '중국어(번체)',
}

export type SummaryRow = readonly [label: string, value: string | undefined]
export interface SummarySection {
  title: string
  rows: readonly SummaryRow[]
}

export interface SummaryInput {
  /** 메일 상단의 양식 이름 — 예: '추천·초대작가 온라인 신청' */
  form: string
  /** 제목줄 앞 표지 — 예: '추천·초대작가 신청' */
  tag: string
  heading: string
  subjectParts: readonly string[]
  sections: readonly SummarySection[]
  link?: { label: string; url: string }
  applicantEmail: string
}

export interface MailContent {
  subject: string
  html: string
  text: string
}

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

export const oneLine = (value: string) => value.replace(/[\r\n\t]+/g, ' ').trim()

export const kst = (date: Date) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date)

const MUTED = '#4a5263'
const INK = '#0b1733'
const RULE = '#e4dfd2'

export function buildSummary(input: SummaryInput): MailContent {
  const subject = oneLine(`[${input.tag}] ${input.subjectParts.join(' · ')}`).slice(0, 200)

  const text = [
    `${input.form}이 접수되었습니다.`,
    '',
    ...input.sections.flatMap(section => [
      `■ ${section.title}`,
      ...section.rows.map(([label, value]) => `- ${label}: ${value?.trim() || '(없음)'}`),
      '',
    ]),
    ...(input.link ? [`${input.link.label}: ${input.link.url}`, ''] : []),
    '이 메일에 회신하면 신청인에게 바로 답장됩니다.',
  ].join('\n')

  const cell = (value: string | undefined) =>
    value?.trim()
      ? escapeHtml(value.trim()).replace(/\r?\n/g, '<br>')
      : '<span style="color:#6b7385">(없음)</span>'
  const table = (section: SummarySection) => `
    <h2 style="font-size:15px;margin:28px 0 8px;color:${INK};border-bottom:1px solid ${INK};padding-bottom:6px">${escapeHtml(section.title)}</h2>
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;line-height:1.6">
      ${section.rows
        .map(
          ([label, value]) => `<tr>
        <th scope="row" style="text-align:left;vertical-align:top;width:34%;padding:8px 12px 8px 0;color:${MUTED};font-weight:500;border-bottom:1px solid ${RULE}">${escapeHtml(label)}</th>
        <td style="vertical-align:top;padding:8px 0;color:${INK};border-bottom:1px solid ${RULE}">${cell(value)}</td>
      </tr>`
        )
        .join('')}
    </table>`

  const link = input.link
    ? `<p style="margin:24px 0"><a href="${escapeHtml(input.link.url)}" style="display:inline-block;background:${INK};color:#fbf8ef;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px">${escapeHtml(input.link.label)}</a></p>`
    : ''

  const html = `<!doctype html>
<html lang="ko"><body style="margin:0;background:#fbf8ef;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
  <div style="max-width:640px;margin:0 auto;padding:32px 24px;color:${INK}">
    <p style="margin:0 0 4px;font-size:13px;color:${MUTED}">동양서예협회 · ${escapeHtml(input.form)}</p>
    <h1 style="margin:0;font-size:20px;line-height:1.4">${escapeHtml(input.heading)}</h1>
    ${input.sections.map(table).join('')}
    ${link}
    <p style="margin:24px 0 0;font-size:13px;color:${MUTED}">이 메일에 회신하면 신청인(${escapeHtml(input.applicantEmail)})에게 바로 답장됩니다.</p>
  </div>
</body></html>`

  return { subject, html, text }
}

export class MailError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    /** Brevo 가 준 거절 code — 예: unauthorized, invalid_parameter */
    readonly code?: string
  ) {
    super(message)
    this.name = 'MailError'
  }
}

export interface MailConfig {
  apiKey: string
  to: string
  from: string
  fromName: string
}

/**
 * Brevo 가 받지 않았다고 확실히 답했는지 — 4xx(요청 거절)만 확실하다. 5xx·시간 초과·연결 끊김은
 * Brevo 가 이미 받아 보냈을 수도 있어 불확실하다(접수 기록과 첨부를 지우면 안 된다).
 */
export const mailRejected = (cause: unknown): boolean =>
  cause instanceof MailError &&
  cause.status !== undefined &&
  cause.status >= 400 &&
  cause.status < 500

/** 서버 환경변수에서 메일 설정을 읽는다. 키가 없으면 null — 라우트가 접수를 막는다 */
export function mailConfig(env: NodeJS.ProcessEnv = process.env): MailConfig | null {
  const apiKey = env.BREVO_API_KEY?.trim()
  if (!apiKey) return null
  return {
    apiKey,
    to: env.APPLICATION_MAIL_TO?.trim() || 'info@orientalcalligraphy.org',
    from: env.APPLICATION_MAIL_FROM?.trim() || 'info@orientalcalligraphy.org',
    fromName: '동양서예협회',
  }
}

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email'

const EMAIL = /[^\s@<>"']+@[^\s@<>"']+/g

/** Brevo 거절 응답에서 code·message 만 꺼낸다. 이메일 주소는 가리고 한 줄 200자로 자른다 */
async function rejectionDetail(response: Response): Promise<{ code?: string; message?: string }> {
  const body = (await response.json().catch(() => null)) as {
    code?: unknown
    message?: unknown
  } | null
  const clean = (value: unknown) =>
    typeof value === 'string' ? oneLine(value.replace(EMAIL, '[email]')).slice(0, 200) : undefined
  return { code: clean(body?.code), message: clean(body?.message) }
}

/**
 * Brevo 거래 메일 API 로 보낸다. 201 이 아니면 MailError.
 * 거절 사유를 알 수 있게 상태와 Brevo 의 code·message 만 로그에 남긴다 — 신청 내용·주소·키는 남기지 않는다.
 */
export async function sendMail(
  config: MailConfig,
  content: MailContent,
  replyTo: { email: string; name: string },
  tag: string,
  fetchImpl: typeof fetch = fetch
): Promise<string | null> {
  const response = await fetchImpl(BREVO_ENDPOINT, {
    method: 'POST',
    headers: {
      'api-key': config.apiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: config.from, name: config.fromName },
      to: [{ email: config.to, name: '동양서예협회 사무국' }],
      replyTo: { email: replyTo.email, name: oneLine(replyTo.name).slice(0, 70) },
      subject: content.subject,
      htmlContent: content.html,
      textContent: content.text,
      tags: [tag],
    }),
    signal: AbortSignal.timeout(15_000),
  })
  if (response.status !== 201) {
    const { code, message } = await rejectionDetail(response)
    // console 은 next.config 의 removeConsole 이 배포 빌드에서 지운다 — Vercel 로그에 남도록 stderr 에 직접 쓴다
    process.stderr.write(
      `[applications] Brevo rejected the message ${JSON.stringify({
        status: response.status,
        code: code ?? null,
        message: message ?? null,
        tag,
      })}\n`
    )
    throw new MailError('Brevo rejected the message', response.status, code)
  }
  const body = (await response.json().catch(() => null)) as { messageId?: unknown } | null
  return typeof body?.messageId === 'string' ? body.messageId : null
}
