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
 * referenceSeconds 는 서버 시각이어야 한다(세션 토큰의 발급 시각 iat) — 회원 PC 시계가 틀려도
 * 판단이 어긋나지 않게 기기 시계(Date.now)는 토큰을 읽지 못할 때만 쓴다.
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

const SEEN_KEY = 'asca-recovery-token-seen'

/**
 * 지금의 서버 시각 추정(초). 토큰 발급 시각(iat)에, 이 탭이 그 토큰을 처음 본 뒤 흐른 시간을 더한다.
 * 같은 토큰을 오래 들고 있어도 1시간 제한이 흐르게 하고(iat 만 쓰면 토큰 수명 동안 시간이 멈춘다),
 * 기기 시계가 몇 시간 틀려도 '흐른 시간'만 쓰므로 판단이 어긋나지 않는다.
 * iat 를 읽지 못하면 기기 시계를 쓴다.
 */
export function serverNowSeconds(
  issuedAt: number | undefined,
  deviceNow: number = Date.now() / 1000,
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = safeSessionStorage()
): number {
  if (issuedAt === undefined) return deviceNow
  let seenAt = deviceNow
  try {
    const saved = JSON.parse(storage?.getItem(SEEN_KEY) ?? 'null') as {
      iat?: unknown
      seenAt?: unknown
    } | null
    if (saved && saved.iat === issuedAt && typeof saved.seenAt === 'number') {
      seenAt = saved.seenAt
    } else {
      storage?.setItem(SEEN_KEY, JSON.stringify({ iat: issuedAt, seenAt: deviceNow }))
    }
  } catch {
    /* Storage may be unavailable: count from now. */
  }
  return issuedAt + Math.max(0, deviceNow - seenAt)
}

function safeSessionStorage(): Storage | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
  } catch {
    return undefined
  }
}
