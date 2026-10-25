import { test, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
test('내 공간 → 프로필·사진 저장 → 공개 페이지, 소유권·비공개 전환 검증', async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000)
  const api = process.env.AUTH_E2E_API_URL!
  expect(new URL(api).hostname).toBe('127.0.0.1')
  const service = createClient(api, process.env.AUTH_E2E_SERVICE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const id = randomUUID(),
    foreign = randomUUID(),
    work = randomUUID()
  const email = `editor-${randomUUID()}@example.test`,
    password = `Fixture-${randomUUID()}!`
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true })
  expect(created.error).toBeNull()
  const account = created.data.user!.id
  const oldSlug = `fixture-old-${id.slice(0, 8)}`
  const newSlug = `fixture-new-${id.slice(0, 8)}`
  const publicContext = await browser.newContext()
  let uploadedPath: string | null = null
  try {
    expect(
      (
        await service.from('artists').insert([
          {
            id,
            name: 'Profile fixture',
            membership_type: '초대작가',
            claimed_by_user_id: account,
            bio: 'Before',
            slug: oldSlug,
          },
          { id: foreign, name: 'Other fixture', membership_type: '초대작가', slug: null },
        ])
      ).error
    ).toBeNull()
    expect(
      (
        await service.from('artworks').insert({
          id: work,
          artist_id: id,
          title: 'Featured fixture',
          description: 'Local fake artwork',
          category: 'calligraphy',
          medium: 'ink',
          dimensions: {},
          year_created: 2026,
          status: 'published',
          images: { main: { url: '/placeholder.svg' } },
        })
      ).error
    ).toBeNull()
    await page.addInitScript(() => localStorage.setItem('asca-language', 'ko'))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/sign-in')
    await page.getByLabel('이메일', { exact: true }).fill(email)
    await page.getByLabel('비밀번호', { exact: true }).fill(password)
    await page.getByRole('button', { name: '로그인', exact: true }).click()
    await expect(page).toHaveURL(/\/profile$/)
    await page.getByRole('link', { name: '프로필 고치기', exact: true }).first().click()
    await expect(page.getByLabel('이름', { exact: true })).toHaveValue('Profile fixture')
    await expect(page.getByRole('button', { name: '프로필 저장', exact: true })).toBeDisabled()
    await page.getByLabel('이름', { exact: true }).fill('Edited fixture')
    await page.getByLabel('이름 (한자)', { exact: true }).fill('試驗')
    await page.getByLabel('호', { exact: true }).fill('글꽃')
    await page.getByLabel('소개', { exact: true }).fill('A new public biography')
    await page.getByLabel('나만의 페이지 주소', { exact: true }).fill(newSlug)
    await page.getByLabel('작가의 메시지', { exact: true }).fill('My creative message')
    await page.getByLabel('대표 작품', { exact: true }).selectOption(work)
    await page.getByRole('button', { name: '경력 추가', exact: true }).click()
    await page.getByLabel('1. 연도 (선택)', { exact: true }).fill('2026')
    await page.getByLabel('경력 내용', { exact: true }).fill('Fixture exhibition')
    await page.getByLabel('인스타그램', { exact: true }).fill('@fixture.artist')
    const pixels = await sharp({
      create: { width: 600, height: 800, channels: 3, background: '#224466' },
    })
      .png()
      .toBuffer()
    await page
      .getByLabel('사진 선택', { exact: true })
      .setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: pixels })
    await expect(page.locator('canvas')).toBeVisible()
    await page.getByLabel('사진 확대', { exact: true }).focus()
    await page.keyboard.press('ArrowRight')
    // Font enlargement, keyboard focus and horizontal reflow on the actual editor.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const overflow = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
      elements: [...document.querySelectorAll('body *')]
        .filter(el => {
          const rect = el.getBoundingClientRect()
          return rect.width > 0 && rect.right > innerWidth + 1
        })
        .slice(0, 12)
        .map(el => ({
          tag: el.tagName,
          id: el.id,
          class: el.className,
          right: el.getBoundingClientRect().right,
        })),
    }))
    expect(overflow.scroll, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.width + 1)
    await page.evaluate(axeSource)
    const violations = await page.evaluate(async () => {
      const axe = (
        window as unknown as {
          axe: { run: (root: Element, opts: object) => Promise<{ violations: unknown[] }> }
        }
      ).axe
      return (
        await axe.run(document.querySelector('main.member-profile')!, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
        })
      ).violations
    })
    expect(violations).toEqual([])
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
    await page.getByRole('button', { name: '프로필 저장', exact: true }).click()
    await expect(page.locator('#profile-errors')).toContainText('프로필을 저장했습니다.')
    await page.goto('/profile')
    await expect(
      page.getByRole('heading', { name: 'Edited fixture', exact: true }).first()
    ).toBeVisible()
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.screenshot({ path: test.info().outputPath('dashboard-desktop.png'), fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true
    )
    await page.evaluate(axeSource)
    const dashboardViolations = await page.evaluate(async () => {
      const axe = (
        window as unknown as {
          axe: { run: (root: Element, opts: object) => Promise<{ violations: unknown[] }> }
        }
      ).axe
      return (
        await axe.run(document.querySelector('.member-dashboard')!, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
        })
      ).violations
    })
    expect(dashboardViolations).toEqual([])
    await page.screenshot({
      path: test.info().outputPath('dashboard-mobile-200.png'),
      fullPage: true,
    })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
    const editLink = page.getByRole('link', { name: '프로필 고치기', exact: true }).first()
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab')
      if (await editLink.evaluate(el => el === document.activeElement)) break
    }
    await expect(editLink).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('이름', { exact: true })).toHaveValue('Edited fixture')
    const stored = await service
      .from('artists')
      .select('profile_image_path,updated_at')
      .eq('id', id)
      .single()
    expect(stored.error).toBeNull()
    uploadedPath = stored.data!.profile_image_path
    expect(uploadedPath).toMatch(new RegExp(`^member-portraits/${id}/`))
    const visitor = await publicContext.newPage()
    await visitor.goto(`/artists/${id}`)
    expect((await visitor.request.get(`/artists/${oldSlug}`)).status()).toBe(200)
    expect((await visitor.request.get(`/artists/${newSlug}`)).status()).toBe(200)
    await expect(
      visitor.getByRole('heading', { name: 'Edited fixture', exact: true })
    ).toBeVisible()
    await expect(visitor.getByText('A new public biography', { exact: true })).toBeVisible()
    await expect(visitor.getByText('Fixture exhibition', { exact: true })).toBeVisible()
    await expect(visitor.getByText('My creative message', { exact: true })).toBeVisible()
    await expect(visitor.getByRole('heading', { name: '대표 작품', exact: true })).toBeVisible()
    await expect(visitor.getByRole('link', { name: '인스타그램', exact: true })).toHaveAttribute(
      'href',
      'https://www.instagram.com/fixture.artist'
    )
    const image = visitor.locator('.ap-portrait img')
    await expect(image).toHaveAttribute('src', new RegExp(`/api/artists/${id}/portrait`))
    expect(await image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(
      true
    )
    const photo = await visitor.request.get(`/api/artists/${id}/portrait`)
    expect(photo.status()).toBe(200)
    const metadata = await sharp(await photo.body()).metadata()
    expect([metadata.width, metadata.height, metadata.format]).toEqual([900, 1200, 'webp'])
    for (const target of [
      `/api/artists/${id}/portrait`,
      `http://localhost:3105/api/artists/${id}/portrait`,
      `/api/%61rtists/${id}/portrait`,
      `/api/profile/artists/${id}/portrait`,
    ]) {
      expect(
        (
          await visitor.request.get(`/_next/image?url=${encodeURIComponent(target)}&w=640&q=75`)
        ).status()
      ).toBe(400)
    }
    const origin = 'http://localhost:3105'
    expect(
      (
        await page.request.patch(`/api/profile/artists/${foreign}`, {
          headers: { origin },
          data: { bio: 'forbidden' },
        })
      ).status()
    ).toBe(403)
    expect(
      (
        await page.request.patch(`/api/profile/artists/${id}`, {
          headers: { origin: 'https://evil.example' },
          data: { bio: 'forbidden' },
        })
      ).status()
    ).toBe(403)
    for (const field of ['visibility', 'membership_type', 'dues_status', 'claimed_by_user_id']) {
      expect(
        (
          await page.request.patch(`/api/profile/artists/${id}`, {
            headers: { origin },
            data: { [field]: 'forbidden' },
          })
        ).status()
      ).toBe(400)
    }
    expect(
      (
        await page.request.patch(`/api/profile/artists/${id}`, {
          headers: { origin },
          data: { featuredArtworkId: randomUUID() },
        })
      ).status()
    ).toBe(400)
    expect(
      (
        await service
          .from('artists')
          .update({ dues_status: '자격 정지', updated_at: new Date().toISOString() })
          .eq('id', id)
          .eq('claimed_by_user_id', account)
      ).error
    ).toBeNull()
    expect((await visitor.request.get(`/api/artists/${id}/portrait`)).status()).toBe(404)
    expect((await visitor.request.get(`/artists/${id}`)).status()).toBe(404)
    expect((await page.request.get(`/api/profile/artists/${id}/portrait`)).status()).toBe(200)
    // Stale saves preserve the form rather than overwriting another update.
    await page.route(`**/api/profile/artists/${id}`, async route => {
      if (route.request().method() === 'PATCH') {
        const incoming = route.request().postDataJSON()
        const changed = await service
          .from('artists')
          .update({ updated_at: new Date(Date.now() + 60_000).toISOString() })
          .eq('id', id)
          .eq('claimed_by_user_id', account)
          .select('updated_at')
          .single()
        expect(changed.error).toBeNull()
        expect(changed.data!.updated_at).not.toBe(incoming.expectedUpdatedAt)
      }
      await route.continue()
    })
    await page.getByLabel('소개', { exact: true }).fill('My unsaved biography')
    const staleResponse = page.waitForResponse(
      response =>
        response.request().method() === 'PATCH' &&
        new URL(response.url()).pathname === `/api/profile/artists/${id}`
    )
    await page.getByRole('button', { name: '프로필 저장', exact: true }).click()
    const staleSave = await staleResponse
    const staleResult = await staleSave.json()
    expect(staleSave.status(), JSON.stringify(staleResult)).toBe(409)
    expect(staleResult.code).toBe('PROFILE_CONFLICT')
    await expect(page.locator('#profile-errors')).toContainText('다른 곳에서 정보가 바뀌었거나')
    await expect(page.getByLabel('소개', { exact: true })).toHaveValue('My unsaved biography')
    await page.unroute(`**/api/profile/artists/${id}`)
    expect(
      (
        await service
          .from('artists')
          .update({ claimed_by_user_id: null })
          .eq('id', id)
          .eq('claimed_by_user_id', account)
      ).error
    ).toBeNull()
    expect(
      (
        await page.request.patch(`/api/profile/artists/${id}`, {
          headers: { origin },
          data: { bio: 'forbidden' },
        })
      ).status()
    ).toBe(403)
    expect((await page.request.get(`/api/profile/artists/${id}/portrait`)).status()).toBe(403)
  } finally {
    await publicContext.close()
    const current = await service
      .from('artists')
      .select('profile_image_path')
      .eq('id', id)
      .maybeSingle()
    if (current.data?.profile_image_path?.startsWith(`member-portraits/${id}/`))
      uploadedPath = current.data.profile_image_path
    if (uploadedPath) await service.storage.from('artist-profile-images').remove([uploadedPath])
    await service.from('artworks').delete().eq('id', work)
    await service.from('artists').delete().in('id', [id, foreign])
    await service.auth.admin.deleteUser(account)
  }
})
