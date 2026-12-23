import { isRecoverySession, tokenIssuedAt } from '../recovery-session'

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
