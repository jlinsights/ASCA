import { shrinkPhoto } from '../shrink-photo'

describe('shrinkPhoto', () => {
  const original = (globalThis as any).createImageBitmap
  afterEach(() => {
    ;(globalThis as any).createImageBitmap = original
  })

  it('서버가 받지 않는 형식(GIF)은 바꾸지 않고 그대로 보내 서버가 거절하게 한다', async () => {
    const decode = jest.fn()
    ;(globalThis as any).createImageBitmap = decode
    const gif = new File([new Uint8Array(10)], 'a.gif', { type: 'image/gif' })
    expect(await shrinkPhoto(gif)).toBe(gif)
    expect(decode).not.toHaveBeenCalled()
  })

  it('JPEG 은 줄이려고 디코딩한다', async () => {
    const decode = jest.fn().mockRejectedValue(new Error('no decoder'))
    ;(globalThis as any).createImageBitmap = decode
    const jpeg = new File([new Uint8Array(10)], 'a.jpg', { type: 'image/jpeg' })
    expect(await shrinkPhoto(jpeg)).toBe(jpeg)
    expect(decode).toHaveBeenCalled()
  })
})
