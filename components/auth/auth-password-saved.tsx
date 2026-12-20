'use client'

import type { RefObject } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { Button } from '@/components/ui/button'

/** 새 비밀번호 저장 완료 — 바로 이동하면 저장됐는지 알아차리기 어려워 같은 화면에 먼저 보여 준다 */
export function AuthPasswordSaved({
  titleRef,
}: {
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const { t } = useLanguage()
  return (
    <section className='space-y-5' aria-labelledby='auth-saved-title'>
      <div role='status' className='asca-auth__saved'>
        <h2 id='auth-saved-title' ref={titleRef} tabIndex={-1} className='font-serif text-2xl'>
          {t('authNativeResetSavedTitle')}
        </h2>
        <p>{t('authNativeResetSavedBody')}</p>
      </div>
      <Button asChild className='w-full'>
        <Link href='/profile?password=updated'>{t('authNativeResetContinue')}</Link>
      </Button>
    </section>
  )
}
