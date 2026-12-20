'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'

// 인스타그램 하이라이트 커버(募·展·作·學·會)와 같은 다섯 갈래를 홈 바로가기로 둔다 (2026-12-20).
// 커버 이미지를 싣지 않고 글자로 그린다 — 받을 파일이 없고, 다크 모드·확대에도 선명하다.
// 한자는 갈래를 가리키는 표지라 언어와 무관하게 그대로 두고, 이름만 번역한다.
const QUICK_LINKS = [
  { mark: '募', labelKey: 'homeQuickContests', href: '/contests' },
  { mark: '展', labelKey: 'homeQuickExhibitions', href: '/exhibitions' },
  { mark: '作', labelKey: 'homeQuickArtists', href: '/artists' },
  { mark: '學', labelKey: 'homeQuickAcademy', href: '/academy' },
  { mark: '會', labelKey: 'homeQuickAbout', href: '/introductions' },
] as const

export function HomeQuickLinks() {
  const { t } = useLanguage()

  return (
    <nav className='asca-quick' aria-label={t('homeQuickLabel')}>
      <ul className='asca-quick__list'>
        {QUICK_LINKS.map(item => (
          <li key={item.href}>
            <Link href={item.href} className='asca-quick__link'>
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
