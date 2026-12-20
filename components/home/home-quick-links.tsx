'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { QUICK_LINKS } from '@/components/layout/quick-links'

// 인스타그램 하이라이트 커버(募·展·作·學·會·規)와 같은 여섯 갈래를 홈 바로가기로 둔다 (2026-12-20).
// 커버 이미지를 싣지 않고 글자로 그린다 — 받을 파일이 없고, 다크 모드·확대에도 선명하다.
// 갈래 표는 components/layout/quick-links.ts 하나를 갈래 페이지 하단 둘러보기와 함께 읽는다.
export function HomeQuickLinks() {
  const { t } = useLanguage()
  const localized = useLocalizedHref()

  return (
    <nav className='asca-quick' aria-label={t('homeQuickLabel')}>
      <ul className='asca-quick__list'>
        {QUICK_LINKS.map(item => (
          <li key={item.href}>
            <Link href={localized(item.href)} className='asca-quick__link'>
              <span className='asca-quick__mark' lang='zh-Hant' aria-hidden='true'>
                {item.mark}
              </span>
              <span className='asca-quick__label'>{t(item.labelKey)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
