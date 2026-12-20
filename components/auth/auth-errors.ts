import type { AuthFormMode } from './auth-form'

/** Supabase Auth 오류 코드 → 화면 문구 키. 제공자의 원문 메시지는 화면에 내보내지 않는다. */
export function authErrorKey(code: string, mode: AuthFormMode): string {
  if (code === 'captcha_failed') return 'authNativeCaptcha'
  if (code === 'email_not_confirmed') return 'authNativeUnconfirmed'
  if (code === 'user_already_exists' || code === 'email_exists') return 'authNativeExisting'
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit')
    return 'authNativeTooSoon'
  if (mode === 'sign-in' && code === 'invalid_credentials') return 'authNativeInvalid'
  return 'authNativeUnavailable'
}

/** 각 화면의 보내기 버튼 문구 키 */
export const SUBMIT_LABEL_KEY: Record<AuthFormMode, string> = {
  'sign-in': 'authNativeSignIn',
  'sign-up': 'authNativeSignUp',
  forgot: 'authNativeRecover',
  reset: 'authNativeReset',
}
