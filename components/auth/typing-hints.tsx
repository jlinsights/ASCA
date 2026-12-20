'use client'

import { useState, type KeyboardEvent } from 'react'
import { useLanguage } from '@/contexts/language-context'

// 한/영 키가 한글로 놓인 채 입력하면 비밀번호·이메일이 한글로 들어간다 — 비밀번호 칸은 가려져 있어 본인이 알아채기 어렵다.
const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/

export function hasHangul(value: string): boolean {
  return HANGUL.test(value)
}

/** 대문자 고정(Caps Lock) 상태 — 키를 누르고 뗄 때마다 다시 읽는다 */
export function useCapsLock() {
  const [on, setOn] = useState(false)
  const read = (event: KeyboardEvent<HTMLInputElement>) =>
    setOn(event.getModifierState?.('CapsLock') ?? false)
  return { on, handlers: { onKeyDown: read, onKeyUp: read, onBlur: () => setOn(false) } }
}

/** 입력하는 순간 보여 주는 키보드 안내 — 한글 입력·대문자 고정 */
export function TypingHint({
  id,
  value,
  capsLock = false,
}: {
  id: string
  value: string
  capsLock?: boolean
}) {
  const { t } = useLanguage()
  const hangul = hasHangul(value)
  if (!hangul && !capsLock) return null
  return (
    <div id={id} role='status' className='asca-auth__typing-hint'>
      {hangul && <p>{t('authNativeHangulTyping')}</p>}
      {capsLock && <p>{t('authNativeCapsLock')}</p>}
    </div>
  )
}
