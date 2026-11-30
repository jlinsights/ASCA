'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    fbq?: (command: 'track', event: 'PageView') => void
  }
}

/**
 * Next.js 링크 이동은 루트 레이아웃을 다시 그리지 않아 픽셀 초기화 스크립트의 PageView 가 첫 페이지에만 나간다.
 * 주소가 바뀔 때마다 PageView 를 보내되, 첫 페이지는 초기화 스크립트가 이미 보냈으므로 건너뛴다.
 * 픽셀의 자동 집계(pushState)는 초기화 스크립트에서 꺼 두어 같은 이동이 두 번 세지지 않는다.
 */
export function MetaPixelPageViews() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.fbq?.('track', 'PageView')
  }, [pathname])

  return null
}
