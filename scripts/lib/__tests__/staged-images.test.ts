/**
 * @jest-environment node
 */
// public/ 에 압축 안 된 JPG·PNG 가 그대로 커밋됐다(500KB 넘는 파일 502개, 2026-12-05).
// 커밋 직전에 이름·형식은 그대로 두고 그 자리에서 줄인다 — 코드가 가리키는 경로가 깨지지 않게.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const { MAX_BYTES, MAX_EDGE, needsWork, compressImage } = require('../staged-images')

// 사진에 가까운 그림 — 부드러운 그라데이션에 약한 잡음
async function photo(width: number, height: number, format: 'jpeg' | 'png') {
  const raw = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3
      const grain = ((x * 7919 + y * 104729) % 17) - 8
      raw[i] = Math.min(255, Math.max(0, (x * 255) / width + grain))
      raw[i + 1] = Math.min(255, Math.max(0, (y * 255) / height + grain))
      raw[i + 2] = Math.min(255, Math.max(0, ((x + y) * 128) / (width + height) + grain))
    }
  const image = sharp(raw, { raw: { width, height, channels: 3 } })
  return format === 'jpeg' ? image.jpeg({ quality: 100 }).toBuffer() : image.png().toBuffer()
}

function tempFile(name: string, data: Buffer) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'staged-images-'))
  const file = path.join(dir, name)
  fs.writeFileSync(file, data)
  return file
}

describe('needsWork', () => {
  it('500KB 를 넘는 JPG·PNG 만 다룬다 (대소문자 무시)', () => {
    expect(needsWork('a/b.jpg', MAX_BYTES + 1)).toBe(true)
    expect(needsWork('a/b.JPG', MAX_BYTES + 1)).toBe(true)
    expect(needsWork('a/b.jpeg', MAX_BYTES + 1)).toBe(true)
    expect(needsWork('a/b.png', MAX_BYTES + 1)).toBe(true)
    expect(needsWork('a/b.jpg', MAX_BYTES)).toBe(false)
    expect(needsWork('a/b.webp', MAX_BYTES * 10)).toBe(false)
    expect(needsWork('a/b.svg', MAX_BYTES * 10)).toBe(false)
  })
})

describe('compressImage', () => {
  jest.setTimeout(30000)

  it('큰 JPG 는 긴 변을 줄이고 같은 이름·형식으로 더 가볍게 덮어쓴다', async () => {
    const file = tempFile('poster.JPG', await photo(2600, 1200, 'jpeg'))
    const before = fs.statSync(file).size
    expect(before).toBeGreaterThan(MAX_BYTES)
    const result = await compressImage(file)
    expect(result.changed).toBe(true)
    const meta = await sharp(file).metadata()
    expect(meta.format).toBe('jpeg')
    expect(Math.max(meta.width!, meta.height!)).toBe(MAX_EDGE)
    expect(fs.statSync(file).size).toBeLessThan(before * 0.9)
  })

  it('PNG 는 PNG 로 남긴다', async () => {
    const file = tempFile('logo.png', await photo(1400, 800, 'png'))
    const before = fs.statSync(file).size
    const result = await compressImage(file)
    expect(result.changed).toBe(true)
    expect((await sharp(file).metadata()).format).toBe('png')
    expect(fs.statSync(file).size).toBeLessThan(before)
  })

  // sharp 는 APNG 의 첫 프레임만 읽는다 — 다시 저장하면 애니메이션이 정지 이미지가 된다
  it('움직이는 PNG(APNG)는 건드리지 않는다', async () => {
    const png = await photo(1400, 800, 'png')
    // IHDR(8바이트 서명 + 25바이트 청크) 바로 뒤에 acTL 청크를 넣어 APNG 로 만든다
    const acTL = Buffer.concat([
      Buffer.from([0, 0, 0, 8]),
      Buffer.from('acTL'),
      Buffer.from([0, 0, 0, 2, 0, 0, 0, 0]),
      Buffer.from([0, 0, 0, 0]),
    ])
    const apng = Buffer.concat([png.subarray(0, 33), acTL, png.subarray(33)])
    const file = tempFile('motion.png', apng)
    expect((await compressImage(file)).changed).toBe(false)
    expect(fs.readFileSync(file).equals(apng)).toBe(true)
  })

  // 팔레트 PNG 를 다시 양자화하면 색이 또 깎인다 — 실제로 773KB → 669KB 로 두 번째에도 덮어썼다(2026-12-05)
  it('이미 줄인 PNG(팔레트)는 다시 압축하지 않는다', async () => {
    const width = 3000
    const height = 2000
    const raw = Buffer.alloc(width * height * 3)
    let seed = 7
    for (let i = 0; i < raw.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      raw[i] = seed >> 23
    }
    const palette = await sharp(raw, { raw: { width, height, channels: 3 } })
      .png({ palette: true, colours: 256 })
      .toBuffer()
    expect(palette.length).toBeGreaterThan(MAX_BYTES)
    const file = tempFile('already.png', palette)
    expect(await compressImage(file)).toMatchObject({ changed: false, skipped: 'palette' })
    expect(fs.readFileSync(file).equals(palette)).toBe(true)
  })

  it('작은 파일은 건드리지 않는다', async () => {
    const data = await sharp({
      create: { width: 200, height: 100, channels: 3, background: '#123456' },
    })
      .jpeg()
      .toBuffer()
    const file = tempFile('small.jpg', data)
    expect((await compressImage(file)).changed).toBe(false)
    expect(fs.readFileSync(file).equals(data)).toBe(true)
  })
})
