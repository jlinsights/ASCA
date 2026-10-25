import 'server-only'
import sharp from 'sharp'

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024
export class PhotoError extends Error {}

/** Decode and re-encode pixels: no SVG, animation, EXIF or caller-controlled filenames. */
export async function preparePortrait(file: File): Promise<Buffer> {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    !file.size ||
    file.size > MAX_PHOTO_BYTES
  )
    throw new PhotoError('INVALID_PHOTO')
  try {
    const input = Buffer.from(await file.arrayBuffer())
    const image = sharp(input, { limitInputPixels: 40_000_000, animated: false })
    const meta = await image.metadata()
    if (!['jpeg', 'png', 'webp'].includes(meta.format ?? '') || (meta.pages ?? 1) !== 1)
      throw new PhotoError('INVALID_PHOTO')
    return await image.rotate().resize(900, 1200, { fit: 'cover' }).webp({ quality: 85 }).toBuffer()
  } catch {
    throw new PhotoError('INVALID_PHOTO')
  }
}
