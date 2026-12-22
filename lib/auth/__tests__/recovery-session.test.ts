import { isRecoverySession } from '../recovery-session'

const now = Date.UTC(2026, 11, 22, 12, 0, 0)
const at = (secondsAgo: number) => Math.floor(now / 1000) - secondsAgo

describe('isRecoverySession', () => {
  it('accepts a recent email link (recovery) or email code (otp) confirmation', () => {
    expect(isRecoverySession([{ method: 'recovery', timestamp: at(60) }], now)).toBe(true)
    expect(isRecoverySession([{ method: 'otp', timestamp: at(60) }], now)).toBe(true)
  })

  it('keeps accepting after an admin completes TOTP on top of the recovery session', () => {
    const methods = [
      { method: 'mfa/totp', timestamp: at(10) },
      { method: 'recovery', timestamp: at(120) },
    ]
    expect(isRecoverySession(methods, now)).toBe(true)
  })

  it('rejects a normal password sign-in, a missing list and an expired confirmation', () => {
    expect(isRecoverySession([{ method: 'password', timestamp: at(10) }], now)).toBe(false)
    expect(isRecoverySession(undefined, now)).toBe(false)
    expect(isRecoverySession([], now)).toBe(false)
    expect(isRecoverySession([{ method: 'recovery', timestamp: at(3601) }], now)).toBe(false)
  })

  it('does not trust a timestamp far in the future', () => {
    expect(isRecoverySession([{ method: 'recovery', timestamp: at(-3600) }], now)).toBe(false)
  })
})
