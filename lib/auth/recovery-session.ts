import { RECOVERY_LINK_HOURS } from './recovery-email'

/**
 * 비밀번호 재설정은 '메일로 본인을 확인한 세션'에서만 허용한다.
 * Supabase Auth 는 세션에 인증 방법(AMR)을 남긴다 — 메일 링크(PKCE 교환)는 'recovery',
 * 메일 속 인증번호(verifyOtp type 'recovery')는 'otp', 일반 로그인은 'password'.
 * ASCA 는 이메일 OTP·매직링크 로그인을 쓰지 않으므로 'otp' 는 비밀번호 찾기 인증번호로만 생긴다.
 * (격리 로컬 스택에서 확인, 2026-12-22)
 */
const RECOVERY_METHODS = new Set(['recovery', 'otp'])

export interface AuthMethodEntry {
  method: string
  /** 초 단위 UNIX 시각 */
  timestamp: number
}

/**
 * 최근(메일 링크 유효 시간 안에) 메일 확인으로 들어온 세션인가.
 * referenceSeconds 는 세션 토큰의 발급 시각(iat, 서버 시계)이다 — 회원 PC 시계가 틀려도 판단이 어긋나지 않는다.
 * 한계: 같은 토큰을 쓰는 동안은 시간이 흐르지 않으므로, 실제 허용은 '1시간 + 액세스 토큰 수명'까지다.
 * 기기 시계(Date.now)는 토큰을 읽지 못할 때만 쓴다.
 * 화면 단계의 안내용 확인이다. 실제 저장 허용 여부(2단계 확인 포함)는 Supabase Auth 서버가 정한다.
 */
export function isRecoverySession(
  methods: readonly AuthMethodEntry[] | null | undefined,
  referenceSeconds: number = Date.now() / 1000
): boolean {
  const window = RECOVERY_LINK_HOURS * 3600
  return (methods ?? []).some(
    entry =>
      RECOVERY_METHODS.has(entry.method) &&
      typeof entry.timestamp === 'number' &&
      referenceSeconds - entry.timestamp <= window
  )
}

/** 세션 토큰(JWT)의 발급 시각(초, 서버 시계). 읽지 못하면 undefined */
export function tokenIssuedAt(accessToken: string | null | undefined): number | undefined {
  try {
    const payload = accessToken?.split('.')[1]
    if (!payload) return undefined
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
    return typeof json.iat === 'number' ? json.iat : undefined
  } catch {
    return undefined
  }
}
