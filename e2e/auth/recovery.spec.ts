import { test, expect, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { createHmac, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { RECOVERY_EMAIL_SUBJECT } from '../../lib/auth/recovery-email'

const officePhone = 'tel:+8250255508700'
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('asca-language', 'ko'))
})
function localUrl(value: string | undefined) {
  const url = new URL(value || '')
  if (url.hostname !== '127.0.0.1') throw Error('Local service required')
  return url
}
function admin() {
  return createClient(
    localUrl(process.env.AUTH_E2E_API_URL).toString(),
    process.env.AUTH_E2E_SERVICE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}
async function recoveryLink(email: string) {
  return (await recoveryMail(email)).link
}
/** 메일 속 6자리 인증번호. 화면·기록에 남기지 않고 입력에만 쓴다. */
async function recoveryCode(email: string) {
  const code = (await recoveryMail(email)).html.match(/letter-spacing:6px">(\d{6})</)?.[1]
  if (!code) throw Error('Local recovery code missing')
  return code
}
async function recoveryMail(email: string) {
  const mailbox = localUrl(process.env.AUTH_E2E_MAIL_URL)
  for (let i = 0; i < 60; i++) {
    const response = await fetch(new URL('/api/v1/messages', mailbox))
    const data = await response.json()
    const item = data.messages?.find(
      (m: { Subject: string; To: { Address: string }[] }) =>
        m.Subject === RECOVERY_EMAIL_SUBJECT && m.To.some(to => to.Address === email)
    )
    if (item) {
      const detail = await fetch(new URL(`/api/v1/message/${item.ID}`, mailbox)).then(r => r.json())
      const html = (detail.HTML || detail.Text).replaceAll('&amp;', '&')
      const link = html.match(/https?:\/\/[^\s"<>]+\/auth\/v1\/verify\?[^\s"<>]+/)?.[0]
      if (!link) throw Error('Local recovery link missing')
      localUrl(link)
      return { link: link as string, html: html as string }
    }
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw Error('Local recovery mail did not arrive')
}
/** RFC 6238 TOTP (SHA-1, 30초, 6자리) — 가상 관리자 계정의 보안 앱 대신 쓴다 */
function totp(secret: string, offsetWindows = 0) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = ''
  for (const c of secret.replace(/=+$/, '').toUpperCase())
    bits += alphabet.indexOf(c).toString(2).padStart(5, '0')
  const key = Buffer.from(
    Array.from({ length: Math.floor(bits.length / 8) }, (_, i) =>
      parseInt(bits.slice(i * 8, i * 8 + 8), 2)
    )
  )
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offsetWindows))
  const hash = createHmac('sha1', key).update(counter).digest()
  const offset = hash[hash.length - 1]! & 15
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
async function tabTo(page: Page, locator: ReturnType<Page['getByRole']>) {
  for (let i = 0; i < 50; i++) {
    await page.keyboard.press('Tab')
    if (await locator.evaluate(el => el === document.activeElement)) return
  }
  throw Error('Keyboard could not reach the requested control')
}

test('기존 회원: 로그인 실패 → 메일 → 새 비밀번호 → 로그인 상태로 내 공간', async ({ page }) => {
  const email = `recovery-${randomUUID()}@example.test`
  const password = `Existing-${randomUUID()}!`
  const client = admin()
  const { data, error } = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  expect(error).toBeNull()
  try {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/sign-in')
    await expect(
      page.getByText('예전 홈페이지에서 쓰시던 비밀번호는 옮겨지지 않았습니다.')
    ).toBeVisible()
    await tabTo(page, page.getByLabel('이메일', { exact: true }))
    await page.keyboard.type(email)
    await page.keyboard.press('Tab')
    await page.keyboard.type('old-webflow-password')
    await tabTo(page, page.getByRole('button', { name: '로그인', exact: true }))
    await page.keyboard.press('Enter')
    await expect(page.locator('.asca-auth [role="alert"]')).toContainText('맞지 않습니다')
    const resetLink = page
      .getByRole('link', { name: '비밀번호 새로 만들기 →', exact: true })
      .first()
    await tabTo(page, resetLink)
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('이메일', { exact: true })).toHaveValue(email)
    await tabTo(
      page,
      page.getByRole('button', { name: '비밀번호 재설정 메일 보내기', exact: true })
    )
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: '안내 메일을 확인해 주세요' })).toBeFocused()
    await expect(page.getByText(email, { exact: true })).toBeVisible()
    await expect(page.getByText(RECOVERY_EMAIL_SUBJECT, { exact: true })).toBeVisible()
    const link = await recoveryLink(email)
    // The user's mailbox is outside the app. Follow the real local mail in the same browser for PKCE.
    await page.goto(link)
    await expect(page).toHaveURL(/\/reset-password$/)
    // 어느 계정의 비밀번호를 바꾸는지 보여 준다
    await expect(page.getByText(email, { exact: true })).toBeVisible()
    const nextPassword = `New-password-${randomUUID()}!`
    await tabTo(page, page.getByLabel('새 비밀번호', { exact: true }))
    await page.keyboard.type(nextPassword)
    await tabTo(page, page.getByLabel('새 비밀번호 다시 입력', { exact: true }))
    await page.keyboard.type(nextPassword)
    await tabTo(page, page.getByRole('button', { name: '새 비밀번호 저장', exact: true }))
    await page.keyboard.press('Enter')
    const saved = page.getByRole('heading', { name: '새 비밀번호가 저장되었습니다.' })
    await expect(saved).toBeFocused()
    await tabTo(page, page.getByRole('link', { name: '내 작가 공간으로 가기', exact: true }))
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/profile\?password=updated$/)
    // 작가 연결 칸(#140)이 불러오는 동안 '처리 중…' status 가 하나 더 있다 — 로그인 상태 줄만 고른다
    await expect(page.getByRole('status').filter({ hasText: '로그인된 상태' })).toBeVisible()
    const session = await page.request.get('/api/auth/session')
    expect(session.ok()).toBeTruthy()
    expect((await session.json()).account.id).toBe(data.user!.id)
  } finally {
    await client.auth.admin.deleteUser(data.user!.id)
  }
})

test('다른 기기에서 메일을 보는 회원: 6자리 인증번호로 새 비밀번호 저장', async ({
  page,
}, testInfo) => {
  const email = `code-${randomUUID()}@example.test`
  const client = admin()
  const { data, error } = await client.auth.admin.createUser({
    email,
    password: `Old-${randomUUID()}!`,
    email_confirm: true,
  })
  expect(error).toBeNull()
  try {
    await page.goto('/forgot-password')
    await page.getByLabel('이메일', { exact: true }).fill(email)
    await page.getByRole('button', { name: '비밀번호 재설정 메일 보내기', exact: true }).click()
    await expect(page.getByRole('heading', { name: '안내 메일을 확인해 주세요' })).toBeFocused()
    const codeField = page.getByLabel('메일의 6자리 인증번호', { exact: true })
    // 가상 계정·토큰 없는 주소에서만 화면을 남긴다
    await page.screenshot({ path: testInfo.outputPath('mail-sent-code.png'), fullPage: true })
    // 틀린 번호는 거절하고, 계정이 있는지는 드러내지 않는다
    await codeField.fill('000000')
    await page.getByRole('button', { name: '인증번호 확인', exact: true }).click()
    await expect(page.locator('.asca-auth [role="alert"]')).toContainText('가장 나중에 온 메일')
    await codeField.fill(await recoveryCode(email))
    await page.getByRole('button', { name: '인증번호 확인', exact: true }).click()
    await expect(page).toHaveURL(/\/reset-password$/)
    await expect(page.getByText(email, { exact: true })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('reset-ready.png'), fullPage: true })
    const nextPassword = `Code-password-${randomUUID()}!`
    await page.getByLabel('새 비밀번호', { exact: true }).fill(nextPassword)
    await page.getByLabel('새 비밀번호 다시 입력', { exact: true }).fill(nextPassword)
    await page.getByRole('button', { name: '새 비밀번호 저장', exact: true }).click()
    await expect(page.getByRole('heading', { name: '새 비밀번호가 저장되었습니다.' })).toBeFocused()
    // 새 비밀번호로 다른 브라우저에서 로그인된다
    const fresh = createClient(
      localUrl(process.env.AUTH_E2E_API_URL).toString(),
      process.env.AUTH_E2E_ANON_KEY!,
      { auth: { persistSession: false } }
    )
    const { error: signInError } = await fresh.auth.signInWithPassword({
      email,
      password: nextPassword,
    })
    expect(signInError).toBeNull()
  } finally {
    await client.auth.admin.deleteUser(data.user!.id)
  }
})

test('2단계 확인(TOTP)을 쓰는 관리자: 복구 뒤 저장은 2단계 확인을 마쳐야 된다', async ({
  page,
}) => {
  const email = `admin-mfa-${randomUUID()}@example.test`
  const password = `Admin-${randomUUID()}!`
  const client = admin()
  const { data, error } = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  expect(error).toBeNull()
  try {
    // 가상 관리자에게 보안 앱(TOTP)을 연결해 둔다
    const member = createClient(
      localUrl(process.env.AUTH_E2E_API_URL).toString(),
      process.env.AUTH_E2E_ANON_KEY!,
      { auth: { persistSession: false } }
    )
    await member.auth.signInWithPassword({ email, password })
    const { data: factor, error: enrollError } = await member.auth.mfa.enroll({
      factorType: 'totp',
    })
    expect(enrollError).toBeNull()
    const secret = factor!.totp.secret
    const { error: verifyError } = await member.auth.mfa.challengeAndVerify({
      factorId: factor!.id,
      code: totp(secret),
    })
    expect(verifyError).toBeNull()

    await page.goto('/forgot-password')
    await page.getByLabel('이메일', { exact: true }).fill(email)
    await page.getByRole('button', { name: '비밀번호 재설정 메일 보내기', exact: true }).click()
    await expect(page.getByRole('heading', { name: '안내 메일을 확인해 주세요' })).toBeFocused()
    await page.goto(await recoveryLink(email))
    await expect(page).toHaveURL(/\/reset-password$/)
    const nextPassword = `Admin-new-${randomUUID()}!`
    const fill = async () => {
      await page.getByLabel('새 비밀번호', { exact: true }).fill(nextPassword)
      await page.getByLabel('새 비밀번호 다시 입력', { exact: true }).fill(nextPassword)
      await page.getByRole('button', { name: '새 비밀번호 저장', exact: true }).click()
    }
    await fill()
    await expect(page.locator('.asca-auth [role="alert"]')).toContainText('아직 바뀌지 않았습니다')
    await page.getByRole('link', { name: /먼저 2단계 확인/ }).click()
    await expect(page).toHaveURL(/\/auth\/mfa\?next=/)
    // 등록에 쓴 번호와 겹치지 않게 다음 30초 구간의 번호를 쓴다
    await page.waitForTimeout(31_000)
    await page.getByLabel('보안 앱의 6자리 숫자', { exact: true }).fill(totp(secret))
    await page.getByRole('button', { name: '6자리 숫자 확인', exact: true }).click()
    await expect(page).toHaveURL(/\/reset-password$/)
    await expect(page.getByText(email, { exact: true })).toBeVisible()
    await fill()
    await expect(page.getByRole('heading', { name: '새 비밀번호가 저장되었습니다.' })).toBeFocused()
  } finally {
    await client.auth.admin.deleteUser(data.user!.id)
  }
})

test('같은 브라우저의 두 탭: 다른 탭에서 다른 계정을 복구하면 어느 비밀번호도 바뀌지 않는다', async ({
  page,
  context,
}) => {
  const client = admin()
  const make = async (tag: string) => {
    const email = `two-tab-${tag}-${randomUUID()}@example.test`
    const password = `Old-${randomUUID()}!`
    const { data, error } = await client.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })
    expect(error).toBeNull()
    return { email, password, id: data.user!.id }
  }
  const a = await make('a')
  const b = await make('b')
  const recoverIn = async (tab: Page, email: string) => {
    await tab.goto('/forgot-password')
    await tab.getByLabel('이메일', { exact: true }).fill(email)
    await tab.getByRole('button', { name: '비밀번호 재설정 메일 보내기', exact: true }).click()
    await expect(tab.getByRole('heading', { name: '안내 메일을 확인해 주세요' })).toBeFocused()
    await tab.goto(await recoveryLink(email))
    await expect(tab).toHaveURL(/\/reset-password$/)
    await expect(tab.getByText(email, { exact: true })).toBeVisible()
  }
  try {
    await recoverIn(page, a.email)
    const other = await context.newPage()
    await recoverIn(other, b.email)
    const nextPassword = `Two-tab-${randomUUID()}!`
    await page.getByLabel('새 비밀번호', { exact: true }).fill(nextPassword)
    await page.getByLabel('새 비밀번호 다시 입력', { exact: true }).fill(nextPassword)
    await page.getByRole('button', { name: '새 비밀번호 저장', exact: true }).click()
    await expect(page.locator('.asca-auth [role="alert"]')).toContainText(
      '저장할 계정이 바뀌었습니다'
    )
    await expect(page.getByText(b.email, { exact: true })).toBeVisible()
    await expect(page.getByLabel('새 비밀번호', { exact: true })).toHaveValue('')
    // 두 계정 모두 예전 비밀번호 그대로다
    for (const account of [a, b]) {
      const anon = createClient(
        localUrl(process.env.AUTH_E2E_API_URL).toString(),
        process.env.AUTH_E2E_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      )
      const { error } = await anon.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      })
      expect(error).toBeNull()
    }
  } finally {
    await client.auth.admin.deleteUser(a.id)
    await client.auth.admin.deleteUser(b.id)
  }
})

test('링크 없이 연 새 비밀번호 화면은 입력 전에 새 링크로 이끈다', async ({ page }) => {
  await page.goto('/reset-password')
  await expect(page.locator('.asca-auth [role="alert"]')).toContainText('휴대전화 메일 앱')
  // 성공 문구와 실패 문구가 함께 보이지 않는다
  await expect(page.locator('.asca-auth')).not.toContainText('확인이 끝났습니다')
  await expect(page.getByLabel('새 비밀번호', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: '새 링크 받기', exact: true })).toHaveAttribute(
    'href',
    '/forgot-password'
  )
})

test('일반 로그인 상태로 연 새 비밀번호 화면은 저장 양식 대신 메일 확인으로 이끈다', async ({
  page,
}) => {
  const email = `signed-in-${randomUUID()}@example.test`
  const password = `Signed-in-${randomUUID()}!`
  const client = admin()
  const { data, error } = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  expect(error).toBeNull()
  try {
    await page.goto('/sign-in')
    await page.getByLabel('이메일', { exact: true }).fill(email)
    await page.getByLabel('비밀번호', { exact: true }).fill(password)
    await page.getByRole('button', { name: '로그인', exact: true }).click()
    await expect(page).not.toHaveURL(/\/sign-in/)
    await page.goto('/reset-password')
    const alert = page.locator('.asca-auth [role="alert"]')
    await expect(alert).toContainText('비밀번호 찾기 메일로만 열 수 있습니다')
    await expect(alert).toContainText(email)
    await expect(page.getByLabel('새 비밀번호', { exact: true })).toHaveCount(0)
  } finally {
    await client.auth.admin.deleteUser(data.user!.id)
  }
})

test('만료된 재설정 링크는 새 링크 요청과 사무국 도움말로 안내', async ({ page }) => {
  await page.goto('/auth/callback?code=expired-fixture&next=/reset-password')
  await expect(page).toHaveURL(/\/forgot-password\?error=callback$/)
  await expect(page.locator('.asca-auth [role="alert"]')).toContainText('새 링크')
  await expect(page.locator(`a[href="${officePhone}"]`)).toBeVisible()
})

for (const width of [360, 390, 768, 1440]) {
  for (const color of ['light', 'dark'] as const) {
    test(`로그인·재설정 ${width}px ${color}: 200% 글자, 키보드, axe`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.addInitScript(theme => localStorage.setItem('theme', theme), color)
      for (const path of ['/sign-in', '/forgot-password', '/reset-password', '/sign-up']) {
        await page.goto(path)
        await expect(page.locator('.asca-auth')).toBeVisible()
        // 메일 링크 없이 연 새 비밀번호 화면은 입력 칸 대신 '새 링크 받기' 안내를 보여 준다
        const linkless = path === '/reset-password'
        if (linkless)
          await expect(page.locator('.asca-auth [role="alert"]')).toContainText('새 링크')
        else await expect(page.locator('.asca-auth input').first()).toBeVisible()
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '200%'
        })
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        )
        expect(overflow).toBeFalsy()
        if (linkless) {
          const action = page.getByRole('link', { name: '새 링크 받기', exact: true })
          expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(48)
          await tabTo(page, action)
          await expect(action).toBeFocused()
        } else {
          const input = page.locator('.asca-auth input:not([type="checkbox"])').first()
          expect(
            await input.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
          ).toBeGreaterThanOrEqual(34)
          const button = page.locator('.asca-auth button').first()
          expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48)
          await tabTo(page, input)
          await expect(input).toBeFocused()
        }
        // addScriptTag also listens to unrelated iframe CSP errors. Inject this
        // test tool in the main frame without changing the application's CSP.
        await page.evaluate(axeSource)
        const violations = await page.evaluate(
          async () =>
            (
              await (window as any).axe.run(document.querySelector('.asca-auth__form'), {
                runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'],
              })
            ).violations
        )
        expect(
          violations.map((v: { id: string; impact: string }) => `${v.id}:${v.impact}`)
        ).toEqual([])
        await page.screenshot({
          path: testInfo.outputPath(`${width}-${color}-${path.slice(1)}.png`),
          fullPage: true,
        })
      }
    })
  }
}
