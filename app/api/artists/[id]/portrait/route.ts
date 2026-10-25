import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isMemberPortrait, PORTRAIT_BUCKET } from '@/lib/profile/portrait'

export const dynamic = 'force-dynamic'
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; sandbox",
}

/** Always anon, even when the visitor has a cookie. Both row and object obey RLS. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.string().uuid().safeParse(id).success)
    return new NextResponse(null, { status: 404, headers })
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
  const { data, error } = await anon
    .from('artists')
    .select('id,profile_image_path')
    .eq('id', id)
    .maybeSingle()
  if (error) return new NextResponse(null, { status: 503, headers })
  if (!data || !isMemberPortrait(id, data.profile_image_path))
    return new NextResponse(null, { status: 404, headers })
  const object = await anon.storage.from(PORTRAIT_BUCKET).download(data.profile_image_path)
  if (object.error || !object.data) return new NextResponse(null, { status: 404, headers })
  return new NextResponse(object.data, { headers: { ...headers, 'Content-Type': 'image/webp' } })
}
