import { getAccount } from '@/lib/auth/server'
import { log } from '@/lib/utils/logger'

/** 로그인한 이용자인지 — 계정을 못 읽으면 로그인하지 않은 것으로 본다(가린 내용이 새는 쪽으로 틀리지 않게) */
export async function signedIn(): Promise<boolean> {
  try {
    return Boolean(await getAccount())
  } catch (error) {
    log.error('artist page account check failed', error)
    return false
  }
}
