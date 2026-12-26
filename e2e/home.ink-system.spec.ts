/**
 * ASCA Homepage — Ink System Editorial (Claude Design 'ASCA Design System' 시안)
 *
 * 이전: home.brand-rollout.spec.ts (Philosophy·WhatWeDo·BrandMessage·ClosingCTA 섹션 —
 * 홈에서 제거됨). 4언어 × 구조·링크 회귀만 본다. 시각 회귀 baseline 은 별도 과제.
 * 언어는 주소로 고른다(/en 등 — lib/i18n/locale-routing.ts).
 */

import { test, expect, Page } from '@playwright/test'

const LANGUAGES = ['ko', 'en', 'ja', 'zh'] as const
type Language = (typeof LANGUAGES)[number]

async function gotoHomeWithLanguage(page: Page, language: Language) {
  // 언어는 주소가 정한다(lib/i18n/locale-routing.ts) — 한국어는 접두사 없이, 나머지는 /en·/ja·/zh
  await page.goto(language === 'ko' ? '/' : `/${language}`)
}

test.describe('home / ink-system — 4언어 구조 회귀', () => {
  for (const lang of LANGUAGES) {
    test.describe(`language=${lang}`, () => {
      test('첫 화면: 협회명·마감 안내만 두고, 작품이 잘리지 않는다', async ({ page }) => {
        await gotoHomeWithLanguage(page, lang)
        const hero = page.locator('.asca-hero')
        await expect(hero.getByRole('heading', { level: 1 })).toBeVisible()
        const art = hero.getByRole('img')
        await expect(art).toBeVisible()
        await expect(art).toHaveCSS('object-fit', 'contain')
        // 버튼·카드는 아래 섹션에 있다 — 공모가 끝나면 마감 안내도 내려가 0개가 된다
        expect(await hero.locator('a, button').count()).toBeLessThanOrEqual(1)
      })

      test('소개: 표어·실적 숫자·문의·작품 링크가 보인다', async ({ page }) => {
        await gotoHomeWithLanguage(page, lang)
        await expect(page.locator('#asca-intro-title')).toHaveText('法古創新 人書俱老')
        // 수치는 연혁 데이터에서 계산 — 최소 창립 연도·교류국은 항상 있다
        const stats = page.locator('.asca-ledger__stat')
        expect(await stats.count()).toBeGreaterThanOrEqual(3)
        await expect(stats.first().locator('dd')).toHaveText('1997')
        // 첫 방문자의 핵심 행동 — 문의 시작·작품 보기 (#214)
        const intro = page.locator('#about')
        await expect(intro.locator('a[href="/contact#inquiry"]')).toBeVisible()
        await expect(intro.locator('a[href="/artworks"]')).toBeVisible()
      })

      test('역대 전시·글·입회 섹션이 모두 보인다', async ({ page }) => {
        await gotoHomeWithLanguage(page, lang)
        for (const id of ['asca-ex-title', 'asca-journal-title', 'asca-join-title']) {
          await expect(page.locator(`#${id}`)).toBeVisible()
        }
        expect(await page.locator('.asca-poster').count()).toBeGreaterThan(0)
      })

      test('역대 전시는 단추로 넘어가고 화면을 옆으로 밀지 않는다', async ({ page }) => {
        await gotoHomeWithLanguage(page, lang)
        const track = page.locator('.asca-archive__track')
        const next = page.locator('.asca-archive__nav button').last()
        await track.scrollIntoViewIfNeeded()
        if (await next.isVisible()) {
          await expect(next).toBeEnabled()
          // 수화 전에 누르면 아무 일도 없다 — 움직일 때까지 다시 누른다
          await expect(async () => {
            await next.click()
            expect(await track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
          }).toPass()
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        )
        expect(overflow).toBe(0)
      })

      test('학술 글 링크는 이 사이트의 /blog/<slug> 를 같은 창에서 연다', async ({ page }) => {
        await gotoHomeWithLanguage(page, lang)
        const links = page.locator('.asca-news__title a')
        expect(await links.count()).toBeGreaterThan(0)
        await expect(links.first()).toHaveAttribute('href', /^\/blog\/[a-z0-9-]+$/)
        await expect(links.first()).not.toHaveAttribute('target', '_blank')
      })

      test('입회 섹션이 입회 안내·문의로 연결된다', async ({ page }) => {
        await gotoHomeWithLanguage(page, lang)
        const join = page.locator('#join')
        await expect(join.locator('a[href="/membership"]')).toBeVisible()
        await expect(join.locator('a[href="/contact"]')).toBeVisible()
      })
    })
  }
})

test('home / 첫 화면 작품은 문서 머리에서 먼저 알리고, 화면 방향에 맞는 한 점만 받는다', async ({
  page,
}) => {
  const works = new Set<string>()
  page.on('request', request => {
    const work = request.url().match(/\/images\/home\/(beopgo-changsin|muae)-/)?.[1]
    if (work) works.add(work)
  })
  const response = await page.goto('/')
  const html = (await response?.text()) ?? ''
  const head = html.slice(0, html.indexOf('</head>'))
  expect(head).toMatch(/<link rel="preload"[^>]*muae-720\.avif/)
  expect(head).toMatch(/<link rel="preload"[^>]*beopgo-changsin-1440\.avif/)

  await expect(page.locator('.asca-hero').getByRole('img')).toBeVisible()
  await page.waitForLoadState('load')
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  expect([...works]).toEqual([width > height ? 'beopgo-changsin' : 'muae'])
})
