'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { regulationHref } from '@/lib/regulations/catalog'
import styles from './record.module.css'

// 회비 규정 제9조(도록비)의 조문 앵커 — 규정 화면은 조문마다 id 를 a<번호> 로 단다
export const CATALOG_REGULATION_HREF = `${regulationHref('membership-dues')}#a9`

/** 전시 공동 도록 안내 — 가격은 적지 않고 규정 원문으로 잇는다(판매 화면이 아니다) */
export function CatalogGuide() {
  const { t } = useLanguage()
  const localHref = useLocalizedHref()
  return (
    <section className={styles.guide} aria-labelledby='catalog-guide-title'>
      <p className={styles.eyebrow}>{t('exCatalogGuideEyebrow')}</p>
      <h2 id='catalog-guide-title'>{t('exCatalogGuideTitle')}</h2>
      <p>{t('exCatalogGuideBody')}</p>
      <ul className={styles.links}>
        <li>
          <Link href={localHref(CATALOG_REGULATION_HREF)}>
            {t('exCatalogGuideRegulation')}
            <ArrowUpRight aria-hidden='true' />
          </Link>
        </li>
        <li>
          <Link href={localHref('/contact')}>
            {t('exCatalogGuideContact')}
            <ArrowUpRight aria-hidden='true' />
          </Link>
        </li>
      </ul>
    </section>
  )
}
