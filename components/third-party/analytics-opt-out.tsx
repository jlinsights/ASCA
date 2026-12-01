'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ANALYTICS_OPT_OUT_KEY, analyticsOptedOut } from './analytics-client'

/**
 * 개인정보처리방침 제13조의 행태정보 수집 거부 버튼. 선택은 이 브라우저에 저장되고, 거부하면 다음 페이지부터
 * GA4·Meta 픽셀을 불러오지 않는다(AnalyticsClient). 이미 실행 중인 태그를 확실히 멈추려고 바꾼 뒤 새로 고친다.
 */
export function AnalyticsOptOut({
  reload = () => window.location.reload(),
}: {
  reload?: () => void
}) {
  // 서버 렌더와 첫 화면을 맞추려고 저장된 값은 마운트 뒤에 읽는다
  const [optedOut, setOptedOut] = useState<boolean | null>(null)
  const [gpc, setGpc] = useState(false)
  // 저장소가 막힌 브라우저(개인정보 보호 설정 등)에서는 선택을 남길 수 없다 — 조용히 넘기지 않고 알린다
  const [storeFailed, setStoreFailed] = useState(false)

  useEffect(() => {
    setOptedOut(analyticsOptedOut())
    setGpc(navigator.globalPrivacyControl === true)
  }, [])

  const change = (next: boolean) => {
    try {
      if (next) window.localStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1')
      else window.localStorage.removeItem(ANALYTICS_OPT_OUT_KEY)
    } catch {
      setStoreFailed(true)
      return
    }
    setStoreFailed(false)
    setOptedOut(next)
    reload()
  }

  if (optedOut === null) return null

  return (
    <div className='rounded-lg border border-border p-4 space-y-2'>
      <p className='text-foreground' role='status'>
        이 브라우저의 행태정보 수집: <strong>{optedOut ? '거부함' : '허용함'}</strong>
        {gpc && ' (브라우저의 Global Privacy Control 설정으로 거부됨)'}
      </p>
      {!gpc && (
        <Button type='button' variant='outline' size='sm' onClick={() => change(!optedOut)}>
          {optedOut ? '행태정보 수집 다시 허용' : '행태정보 수집 거부'}
        </Button>
      )}
      {storeFailed && (
        <p className='text-destructive' role='alert'>
          이 브라우저가 선택을 저장하지 못하게 막고 있어 반영하지 못했습니다. 브라우저의 Global
          Privacy Control(GPC) 설정을 켜면 이 사이트는 행태정보를 수집하지 않습니다.
        </p>
      )}
    </div>
  )
}
