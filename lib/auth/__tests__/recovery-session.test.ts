import { isRecoverySession, serverNowSeconds, tokenIssuedAt } from '../recovery-session'

const now = Date.UTC(2026, 11, 22, 12, 0, 0) / 1000
const at = (secondsAgo: number) => now - secondsAgo

describe('isRecoverySession', () => {
  it('accepts a recent email link (recovery) or email code (otp) confirmation', () => {
    expect(isRecoverySession([{ method: 'recovery', timestamp: at(60) }], now)).toBe(true)
    expect(isRecoverySession([{ method: 'otp', timestamp: at(60) }], now)).toBe(true)
  })

  it('keeps accepting after an admin completes TOTP (observed: totp, recovery)', () => {
    const methods = [
      { method: 'totp', timestamp: at(10) },
      { method: 'recovery', timestamp: at(120) },
    ]
    expect(isRecoverySession(methods, now)).toBe(true)
  })

  it('rejects password sign-in, sign-up confirmation, a missing list and an old confirmation', () => {
    expect(isRecoverySession([{ method: 'password', timestamp: at(10) }], now)).toBe(false)
    expect(isRecoverySession([{ method: 'email/signup', timestamp: at(10) }], now)).toBe(false)
    expect(isRecoverySession(undefined, now)).toBe(false)
    expect(isRecoverySession([], now)).toBe(false)
    expect(isRecoverySession([{ method: 'recovery', timestamp: at(3601) }], now)).toBe(false)
  })

  it('judges by the server-issued token time, not a skewed device clock', () => {
    const verifiedAt = now
    const issuedAt = now + 5 // token issued by the server right after the email check
    // The device clock is 2 hours fast: Date.now() would call this stale, the token time does not
    expect(isRecoverySession([{ method: 'recovery', timestamp: verifiedAt }], issuedAt)).toBe(true)
    // The device clock is 10 minutes slow: the server timestamp looks "in the future", still accepted
    expect(isRecoverySession([{ method: 'otp', timestamp: verifiedAt }], verifiedAt - 600)).toBe(
      true
    )
  })
})

describe('tokenIssuedAt', () => {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  it('reads iat from a JWT payload', () => {
    expect(tokenIssuedAt(`h.${encode({ iat: 1766400000 })}.s`)).toBe(1766400000)
  })
  it('returns undefined for missing or malformed tokens', () => {
    expect(tokenIssuedAt(undefined)).toBeUndefined()
    expect(tokenIssuedAt('not-a-jwt')).toBeUndefined()
    expect(tokenIssuedAt('h.%%%.s')).toBeUndefined()
  })
})

describe('serverNowSeconds', () => {
  const memory = () => {
    const data = new Map<string, string>()
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }
  }

  it('starts at the token issue time and advances with time spent on the same token', () => {
    const storage = memory()
    const iat = now - 1800 // TOTP done 30 minutes after the email check
    const device = now + 7200 // device clock 2 hours fast: only elapsed time is used
    expect(serverNowSeconds(iat, device, storage)).toBe(iat)
    // 40 minutes later, still the same token
    expect(serverNowSeconds(iat, device + 2400, storage)).toBe(iat + 2400)
    const verifiedAt = iat - 1800 // email check: 70 minutes before the second call
    expect(
      isRecoverySession(
        [{ method: 'recovery', timestamp: verifiedAt }],
        serverNowSeconds(iat, device + 2400, storage)
      )
    ).toBe(false)
  })

  it('restarts the count for a new token and never runs backwards', () => {
    const storage = memory()
    serverNowSeconds(now, now, storage)
    expect(serverNowSeconds(now + 100, now + 50, storage)).toBe(now + 100)
    expect(serverNowSeconds(now + 100, now, storage)).toBe(now + 100)
  })

  it('falls back to the device clock without a token, and counts from now without storage', () => {
    expect(serverNowSeconds(undefined, now)).toBe(now)
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {},
    }
    expect(serverNowSeconds(now - 10, now, broken)).toBe(now - 10)
  })
})
