import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAccount } from '@/lib/auth/server'
import { archiveWriter } from '@/lib/archive/writer'
import { isMemberPortrait, PORTRAIT_BUCKET } from '@/lib/profile/portrait'

export const dynamic = 'force-dynamic'
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
}
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const account = await getAccount()
    if (!account) return new NextResponse(null, { status: 401, headers })
    const { id } = await params
    if (!z.string().uuid().safeParse(id).success || !account.artistIds.includes(id))
      return new NextResponse(null, { status: 403, headers })
    const writer = archiveWriter()
    const { data, error } = await writer
      .from('artists')
      .select('id,profile_image_path')
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (error) throw error
    if (!data || !isMemberPortrait(id, data.profile_image_path))
      return new NextResponse(null, { status: 404, headers })
    const photo = await writer.storage.from(PORTRAIT_BUCKET).download(data.profile_image_path)
    if (photo.error || !photo.data) throw photo.error
    return new NextResponse(photo.data, { headers: { ...headers, 'Content-Type': 'image/webp' } })
  } catch {
    return new NextResponse(null, { status: 503, headers })
  }
}
