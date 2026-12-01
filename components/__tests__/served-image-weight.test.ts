/**
 * @jest-environment node
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const root = path.join(__dirname, '..', '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')
const publicSize = (url: string) => statSync(path.join(root, 'public', url)).size

// next.config.js 가 이미지 최적화를 껐다(images.unoptimized — Vercel 한도 초과로 402).
// 그래서 public/ 원본이 그대로 나간다. 2026-12-01 Lighthouse 에서 로그인 패널 사진(1920×2560 JPEG 845KB)이
// /sign-in LCP 7.5초의 원인이었고, 머리글 로고 PNG(103KB)도 모든 페이지에 실렸다 — 미리 줄인 파일을 쓴다.
describe('원본이 그대로 나가는 이미지의 무게', () => {
  const imageSources = (file: string) =>
    [...read(file).matchAll(/'(\/(?:images|logo)\/[^']+\.(?:jpe?g|png|webp|avif))'/g)].map(
      m => m[1]
    )

  it('로그인·가입 패널 사진은 WebP 이고 200KB 를 넘지 않는다', () => {
    const sources = imageSources('components/auth/auth-shell.tsx')
    expect(sources).toHaveLength(2)
    for (const src of sources) {
      expect(src).toMatch(/\.webp$/)
      expect(existsSync(path.join(root, 'public', src))).toBe(true)
      expect(publicSize(src)).toBeLessThan(200_000)
    }
  })

  it('머리글 로고는 WebP 이고 40KB 를 넘지 않는다', () => {
    const sources = imageSources('components/brand/logo.tsx').filter(src =>
      src.includes('asca-logo-')
    )
    expect(sources.sort()).toEqual(['/logo/asca-logo-navy.webp', '/logo/asca-logo-white.webp'])
    for (const src of sources) {
      expect(publicSize(src)).toBeLessThan(40_000)
    }
  })
})
