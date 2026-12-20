'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { QUICK_LINKS, type QuickLinkHref } from './quick-links'
import './section-quick-links.css'

interface SectionQuickLinksProps {
  /** 지금 보고 있는 갈래. 그 표지를 채워 "여기"를 보인다 */
  current: QuickLinkHref
}

/**
 * 갈래 페이지 하단, 푸터 바로 위의 여섯 갈래 둘러보기 (2026-12-20).
 * 위쪽은 이미 헤더 메뉴와 갈래 안 번호 목차(SectionNav)가 맡으니, 본문을 다 읽고
 * 다음 갈래로 넘어가는 자리에 둔다. 붉은 인장은 쓰지 않는다(/brand: 히어로 하단·작품 카드 전용).
 */
export function SectionQuickLinks({ current }: SectionQuickLinksProps) {
  const { t } = useLanguage()
  const localized = useLocalizedHref()

  return (
    <nav className='asca-xnav' aria-labelledby='asca-xnav-title'>
      <div className='asca-xnav__inner'>
        <p id='asca-xnav-title' className='asca-xnav__title'>
          {t('siteQuickNavLabel')}
        </p>
        <ul className='asca-xnav__list'>
          {QUICK_LINKS.map(item => {
            const isCurrent = item.href === current
            return (
              <li key={item.href}>
                <Link
                  href={localized(item.href)}
                  className='asca-xnav__link'
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  <span className='asca-xnav__mark' lang='zh-Hant' aria-hidden='true'>
                    {item.mark}
                  </span>
                  <span className='asca-xnav__label'>{t(item.labelKey)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
