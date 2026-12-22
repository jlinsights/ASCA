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

/** 최근(메일 링크 유효 시간 안에) 메일 확인으로 들어온 세션인가 */
export function isRecoverySession(
  methods: readonly AuthMethodEntry[] | null | undefined,
  now: number = Date.now()
): boolean {
  const nowSeconds = now / 1000
  const window = RECOVERY_LINK_HOURS * 3600
  return (methods ?? []).some(
    entry =>
      RECOVERY_METHODS.has(entry.method) &&
      typeof entry.timestamp === 'number' &&
      nowSeconds - entry.timestamp <= window &&
      // 시계가 약간 어긋나도 받아들이되, 먼 미래 시각은 믿지 않는다
      entry.timestamp - nowSeconds <= 300
  )
}
