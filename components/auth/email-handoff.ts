/**
 * 로그인 → 가입·비밀번호 찾기로 넘어갈 때 입력한 이메일을 이어 준다. 주소(?email=)에 실으면 페이지 주소를
 * 수집하는 분석 태그(GA4·Meta)로 새어 나가므로 이 탭의 sessionStorage 로만 넘기고, 받는 쪽이 바로 지운다.
 */
const EMAIL_HANDOFF_KEY = 'asca-auth-email'
const EMAIL_HANDOFF_TTL = 10 * 60_000

export function handOffEmail(email: string): void {
  try {
    if (email) sessionStorage.setItem(EMAIL_HANDOFF_KEY, JSON.stringify({ email, at: Date.now() }))
    else sessionStorage.removeItem(EMAIL_HANDOFF_KEY)
  } catch {
    /* 저장소가 막혀도 다음 화면에서 다시 입력하면 된다 */
  }
}

export function takeHandedOffEmail(): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(EMAIL_HANDOFF_KEY) || 'null')
    sessionStorage.removeItem(EMAIL_HANDOFF_KEY)
    if (saved && Date.now() - saved.at < EMAIL_HANDOFF_TTL && typeof saved.email === 'string')
      return saved.email.slice(0, 254)
  } catch {
    /* 저장소가 막힌 브라우저 */
  }
  return null
}

/** 비밀번호 찾기 메일을 보낸 뒤 1시간 안에 다시 열면 같은 주소를 채운다(재발송 편의, 비밀번호는 저장하지 않는다) */
export function savedRecoveryEmail(): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem('asca-recovery-email') || 'null')
    if (saved && Date.now() - saved.at < 3_600_000 && typeof saved.email === 'string')
      return saved.email.slice(0, 254)
  } catch {
    /* A blocked browser store does not prevent recovery. */
  }
  return null
}
