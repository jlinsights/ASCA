'use client'

import { LayoutFooter } from '@/components/layout/layout-footer'
import { PageHero, HeroFacts } from '@/components/layout/page-hero'
import { PAGE_HERO_MARKS } from '@/components/layout/page-hero-marks'
import { PrivacyArticlesCollection } from './_components/privacy-articles-collection'
import { PrivacyArticlesRights } from './_components/privacy-articles-rights'

export default function PrivacyPolicyPage() {
  return (
    <div className='min-h-screen bg-transparent'>
      <PageHero
        {...PAGE_HERO_MARKS.privacy}
        title='개인정보처리방침'
        lede='사단법인 동양서예협회 개인정보처리방침'
      >
        <HeroFacts facts={[{ label: '시행일', value: '2026년 12월 26일' }]} />
      </PageHero>

      {/* Privacy Policy Content */}
      <section className='container py-10 md:py-16'>
        <div className='max-w-4xl mx-auto space-y-8'>
          <PrivacyArticlesCollection />

          <PrivacyArticlesRights />
        </div>
      </section>

      <LayoutFooter />
    </div>
  )
}
