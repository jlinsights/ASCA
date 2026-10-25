/** Real local Storage/RLS checks. Never accepts a hosted Supabase URL. */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'

const args = process.env.SUPABASE_WORKDIR ? ['--workdir', process.env.SUPABASE_WORKDIR] : []
const local = JSON.parse(
  execFileSync('supabase', ['status', '-o', 'json', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
)
assert.match(local.API_URL, /^http:\/\/127\.0\.0\.1:\d+$/)
assert.match(local.DB_URL, /^postgresql:\/\/postgres:postgres@127\.0\.0\.1:/)
const options = { auth: { persistSession: false, autoRefreshToken: false } }
const service = createClient(local.API_URL, local.SERVICE_ROLE_KEY, options)
const anon = createClient(local.API_URL, local.ANON_KEY, options)
const artist = randomUUID(),
  hidden = randomUUID()
const path = `member-portraits/${artist}/${randomUUID()}.webp`
const otherPath = `member-portraits/${hidden}/${randomUUID()}.webp`
const bucket = 'artist-profile-images'
const ownWork = randomUUID(),
  otherWork = randomUUID(),
  draftWork = randomUUID()
let userId
let checks = 0
const ok = result => {
  assert.equal(result.error, null, result.error?.message)
  checks++
  return result.data
}
const denied = result => {
  assert.ok(result.error, 'Operation must be denied')
  checks++
}
try {
  const user = ok(
    await service.auth.admin.createUser({
      email: `profile-${randomUUID()}@example.test`,
      password: `Fixture-${randomUUID()}!`,
      email_confirm: true,
    })
  ).user
  userId = user.id
  const member = createClient(local.API_URL, local.ANON_KEY, options)
  // Generate a real session, without printing credentials or fixture identities.
  const link = ok(await service.auth.admin.generateLink({ type: 'magiclink', email: user.email }))
  ok(await member.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' }))
  const pixels = await sharp({
    create: { width: 90, height: 120, channels: 3, background: '#223344' },
  })
    .webp()
    .toBuffer()
  ok(
    await service.from('artists').insert([
      {
        id: artist,
        name: 'Local profile fixture',
        membership_type: '초대작가',
        claimed_by_user_id: userId,
        profile_image_path: path,
        career_entries: [{ year: 2026, text: 'Local exhibition' }],
        social_links: { website: 'https://example.test/' },
      },
      {
        id: hidden,
        name: 'Hidden profile fixture',
        membership_type: '준회원',
        claimed_by_user_id: userId,
        profile_image_path: otherPath,
        social_links: {},
      },
    ])
  )
  ok(await service.storage.from(bucket).upload(path, pixels, { contentType: 'image/webp' }))
  ok(await service.storage.from(bucket).upload(otherPath, pixels, { contentType: 'image/webp' }))
  assert.equal(ok(await service.storage.getBucket(bucket)).public, false)
  const baseWork = {
    category: 'calligraphy',
    medium: 'ink',
    description: 'Local fixture',
    dimensions: {},
    images: {},
    year_created: 2026,
  }
  ok(
    await service.from('artworks').insert([
      { ...baseWork, id: ownWork, artist_id: artist, title: 'Own work', status: 'published' },
      { ...baseWork, id: otherWork, artist_id: hidden, title: 'Other work', status: 'published' },
      { ...baseWork, id: draftWork, artist_id: artist, title: 'Draft work', status: 'draft' },
    ])
  )
  ok(
    await service
      .from('artists')
      .update({ featured_artwork_id: ownWork, artist_message: 'A creative message' })
      .eq('id', artist)
      .eq('claimed_by_user_id', userId)
  )
  denied(await service.from('artists').update({ featured_artwork_id: otherWork }).eq('id', artist))
  denied(await service.from('artists').update({ featured_artwork_id: draftWork }).eq('id', artist))
  denied(
    await service
      .from('artists')
      .update({ career_entries: [{ year: 'invalid', text: 'Fixture' }] })
      .eq('id', artist)
  )
  for (const client of [anon, member]) {
    ok(await client.storage.from(bucket).download(path))
    denied(await client.storage.from(bucket).download(otherPath))
    denied(await client.storage.from(bucket).createSignedUrl(path, 3600))
    const listed = await client.storage.from(bucket).list(`member-portraits/${artist}`)
    assert(listed.error || listed.data.length === 0)
    checks++
    denied(
      await client.storage
        .from(bucket)
        .upload(`member-portraits/${artist}/${randomUUID()}.webp`, pixels, {
          contentType: 'image/webp',
        })
    )
    const removed = await client.storage.from(bucket).remove([path])
    assert(removed.error || removed.data.length === 0)
    checks++
    denied(await client.from('artists').select('claimed_by_user_id').eq('id', artist))
    denied(await client.from('artists').select('dues_status').eq('id', artist))
    denied(await client.from('artists').update({ bio: 'unauthorized' }).eq('id', artist))
    const projection = ok(
      await client
        .from('artists')
        .select(
          'id,career_entries,social_links,profile_image_path,artist_message,featured_artwork_id'
        )
        .eq('id', artist)
        .single()
    )
    assert.equal(projection.career_entries[0].text, 'Local exhibition')
  }
  // A malicious cross-artist attachment must not make a private object downloadable.
  ok(
    await service
      .from('artists')
      .update({ profile_image_path: otherPath })
      .eq('id', artist)
      .eq('profile_image_path', path)
  )
  denied(await anon.storage.from(bucket).download(otherPath))
  ok(
    await service
      .from('artists')
      .update({ profile_image_path: path, dues_status: '자격 정지' })
      .eq('id', artist)
      .eq('profile_image_path', otherPath)
  )
  denied(await anon.storage.from(bucket).download(path))
  denied(await member.storage.from(bucket).download(path))
  const rows = ok(await anon.from('artists').select('id').in('id', [artist, hidden]))
  assert.equal(rows.length, 0)
  console.log(`PASS member profile RLS/Storage: ${checks} assertions`)
} finally {
  await service.storage.from(bucket).remove([path, otherPath])
  await service.from('artworks').delete().in('id', [ownWork, otherWork, draftWork])
  await service.from('artists').delete().in('id', [artist, hidden])
  if (userId) await service.auth.admin.deleteUser(userId)
}
