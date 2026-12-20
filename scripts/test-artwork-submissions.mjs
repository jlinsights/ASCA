/**
 * 작가 본인 작품 올리기 — 격리된 로컬 Supabase 에서 실제 역할·함수·RLS 로 검사한다.
 * 운영 URL 은 쓰지 않는다. SUPABASE_WORKDIR 가 있으면 그 폴더의 로컬 스택을 쓴다.
 * 그림 파일은 다루지 않는다(경로 검사만) — 파일 이동은 API 단위 테스트가 본다.
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'

const workdir = process.env.SUPABASE_WORKDIR ? ['--workdir', process.env.SUPABASE_WORKDIR] : []
const local = JSON.parse(
  execFileSync('supabase', ['status', '-o', 'json', ...workdir], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
)
if (!/^postgresql:\/\/postgres:postgres@127\.0\.0\.1:/.test(local.DB_URL))
  throw Error('Local test database required')

const db = new pg.Client({ connectionString: local.DB_URL })
await db.connect()
const service = createClient(local.API_URL, local.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const anon = createClient(local.API_URL, local.ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const password = `art-${randomUUID()}`
const userIds = []
const artist = randomUUID()
const hiddenArtist = randomUUID()
let checks = 0

const rows = async (sql, params = []) => (await db.query(sql, params)).rows
async function rejectsCode(promise, code, label) {
  await assert.rejects(promise, e => e.code === code, label)
  checks++
}
async function user(label) {
  const email = `art-${label}-${randomUUID()}@example.test`
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true })
  assert.equal(created.error, null, created.error?.message)
  userIds.push(created.data.user.id)
  const client = createClient(local.API_URL, local.ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const signedIn = await client.auth.signInWithPassword({ email, password })
  assert.equal(signedIn.error, null, signedIn.error?.message)
  return { id: created.data.user.id, client }
}
const privateImage = (owner, run = 'r1') => ({
  bucket: 'archive-private',
  path: `artwork-submissions/${owner}/${run}/web.webp`,
  thumbnailPath: `artwork-submissions/${owner}/${run}/thumb.webp`,
  width: 800,
  height: 2400,
})
const fields = {
  title: ' 나는 반딧불 ',
  title_hanja: null,
  title_en: null,
  style: '궁체',
  year_created: 2025,
  width_cm: 70,
  height_cm: 200,
  description: '원문',
}
const submit = (account, target, values = fields, image = privateImage(target)) =>
  db.query('select submit_artist_artwork($1, $2, $3::jsonb, $4::jsonb) as id', [
    account,
    target,
    JSON.stringify(values),
    JSON.stringify(image),
  ])
const update = (account, artwork, values, image = null) =>
  db.query('select update_artist_artwork($1, $2, $3::jsonb, $4::jsonb) as old', [
    account,
    artwork,
    JSON.stringify(values),
    image ? JSON.stringify(image) : null,
  ])
const withdraw = (account, artwork) =>
  db.query('select withdraw_artist_artwork($1, $2) as old', [account, artwork])
const giveBack = (artwork, admin, note) =>
  db.query('select return_artwork_submission($1, $2, $3)', [artwork, admin, note])
const approve = (artwork, admin, image) =>
  db.query('select approve_artwork_submission($1, $2, $3::jsonb) as old', [
    artwork,
    admin,
    JSON.stringify(image),
  ])
const state = async artwork =>
  (
    await rows(
      `select w.status::text, w.created_by, s.state, s.review_note
         from artworks w join artwork_submissions s on s.artwork_id = w.id where w.id=$1`,
      [artwork]
    )
  )[0]
const publicSees = async artwork =>
  ((await anon.from('artworks').select('id').eq('id', artwork)).data ?? []).length === 1

try {
  const owner = await user('owner')
  const stranger = await user('stranger')
  const admin = await user('admin')
  await db.query("update account_profiles set role='admin' where id=$1", [admin.id])
  await db.query(
    `insert into artists(id, name, visibility, membership_type, claimed_by_user_id)
     values ($1, '작품 시험', 'public', '초대작가', $2), ($3, '숨김 시험', 'hidden', '준회원', $4)`,
    [artist, owner.id, hiddenArtist, stranger.id]
  )

  // 1. 연결되지 않은 계정·숨겨진 작가는 올리지 못한다
  await rejectsCode(submit(stranger.id, artist), 'P0002', 'stranger submit')
  await rejectsCode(submit(stranger.id, hiddenArtist), 'AW001', 'hidden artist submit')

  // 2. 허용 밖 칸·빈 제목·다른 작가 폴더·공개 버킷 그림은 거부한다
  await rejectsCode(
    submit(owner.id, artist, { ...fields, status: 'published' }),
    '22023',
    'protected field'
  )
  await rejectsCode(submit(owner.id, artist, { ...fields, title: '  ' }), '22023', 'empty title')
  await rejectsCode(
    submit(owner.id, artist, fields, privateImage(hiddenArtist)),
    '22023',
    "other artist's folder"
  )
  await rejectsCode(
    submit(owner.id, artist, fields, { ...privateImage(artist), bucket: 'artwork-images' }),
    '22023',
    'public bucket image'
  )

  // 3. 올린 작품은 검토 중이고 공개되지 않는다
  const first = (await submit(owner.id, artist)).rows[0].id
  assert.deepEqual(await state(first), {
    status: 'pending_review',
    created_by: 'artist',
    state: 'pending',
    review_note: null,
  })
  const [saved] = await rows(
    'select title, medium, style, tags, dimensions, width_cm::float as width from artworks where id=$1',
    [first]
  )
  assert.deepEqual(saved, {
    title: '나는 반딧불',
    medium: '궁체',
    style: '궁체',
    tags: ['궁체'],
    dimensions: { width: 70, height: 200, unit: 'cm' },
    width: 70,
  })
  assert.equal(await publicSees(first), false)
  checks += 3

  // 4. 회원 역할로는 검토 표를 읽지도, 함수를 부르지도 못한다
  const read = await owner.client.from('artwork_submissions').select('artwork_id')
  assert.ok(read.error || read.data.length === 0, 'member must not read submissions')
  const call = await owner.client.rpc('submit_artist_artwork', {
    p_account: owner.id,
    p_artist: artist,
    p_fields: fields,
    p_image: privateImage(artist),
  })
  assert.ok(call.error, 'member must not call the submit function')
  const sneak = await owner.client.rpc('approve_artwork_submission', {
    p_artwork: first,
    p_admin: admin.id,
    p_image: privateImage(artist),
  })
  assert.ok(sneak.error, 'member must not call the approve function')
  checks += 3

  // 5. 관리자가 아니면 돌려보내거나 승인하지 못한다. 사유 없는 돌려보내기는 거부한다
  await rejectsCode(giveBack(first, owner.id, '고쳐 주세요'), '42501', 'non-admin return')
  await rejectsCode(giveBack(first, admin.id, '  '), '22023', 'empty return note')

  // 6. 돌려보내면 사유가 남고 작가가 고쳐 다시 보낼 수 있다(그림을 바꾸면 옛 그림 정보가 돌아온다)
  await giveBack(first, admin.id, '낙관이 잘렸어요')
  assert.deepEqual(await state(first), {
    status: 'draft',
    created_by: 'artist',
    state: 'returned',
    review_note: '낙관이 잘렸어요',
  })
  const old = (
    await update(
      owner.id,
      first,
      { ...fields, title: '나는 반딧불 2', width_cm: null },
      privateImage(artist, 'r2')
    )
  ).rows[0].old
  assert.equal(old.path, privateImage(artist).path)
  assert.deepEqual(await state(first), {
    status: 'pending_review',
    created_by: 'artist',
    state: 'pending',
    review_note: null,
  })
  const [edited] = await rows('select title, dimensions, width_cm from artworks where id=$1', [
    first,
  ])
  assert.deepEqual(edited, { title: '나는 반딧불 2', dimensions: {}, width_cm: null })
  await rejectsCode(update(stranger.id, first, fields), 'P0002', 'stranger update')
  checks += 4

  // 7. 승인은 공개 버킷의 이 작품 폴더 그림만 받고, 승인하면 공개된다
  await rejectsCode(
    approve(first, admin.id, privateImage(artist, 'r2')),
    '22023',
    'approve with private image'
  )
  const publicImage = {
    bucket: 'artwork-images',
    path: `${first}/run/web.webp`,
    thumbnailPath: `${first}/run/thumb.webp`,
    width: 800,
    height: 2400,
  }
  const replaced = (await approve(first, admin.id, publicImage)).rows[0].old
  assert.equal(replaced.path, privateImage(artist, 'r2').path)
  assert.equal((await state(first)).status, 'published')
  assert.equal((await state(first)).state, 'approved')
  const [published] = await rows('select published_at, images from artworks where id=$1', [first])
  assert.ok(published.published_at)
  assert.deepEqual(published.images, { main: publicImage })
  assert.equal(await publicSees(first), true)
  checks += 4

  // 8. 공개된 작품은 작가가 고치거나 거두지 못하고, 두 번 승인되지 않는다
  await rejectsCode(update(owner.id, first, fields), '55000', 'edit after publish')
  await rejectsCode(withdraw(owner.id, first), '55000', 'withdraw after publish')
  await rejectsCode(approve(first, admin.id, publicImage), '55000', 'approve twice')

  // 9. 검토 중 작품은 거둘 수 있고, 작품 행이 지워진다
  const second = (await submit(owner.id, artist)).rows[0].id
  const gone = (await withdraw(owner.id, second)).rows[0].old
  assert.equal(gone.bucket, 'archive-private')
  assert.equal((await rows('select id from artworks where id=$1', [second])).length, 0)
  checks += 2

  // 10. 승인하기 전에 작가 페이지가 숨겨지면 승인하지 않는다
  const third = (await submit(owner.id, artist)).rows[0].id
  await db.query("update artists set membership_type='준회원' where id=$1", [artist])
  await rejectsCode(
    approve(third, admin.id, {
      ...publicImage,
      path: `${third}/r/web.webp`,
      thumbnailPath: `${third}/r/thumb.webp`,
    }),
    'AW001',
    'approve for hidden artist'
  )
  await db.query("update artists set membership_type='초대작가' where id=$1", [artist])

  // 11. 검토 중·돌려받은 작품은 20점까지
  for (let i = 1; i < 20; i++) await submit(owner.id, artist)
  await rejectsCode(submit(owner.id, artist), 'AW002', 'open submission limit')

  // 12. 연결이 해제된 계정은 더 이상 고치거나 올리지 못한다
  await db.query('update artists set claimed_by_user_id=null where id=$1', [artist])
  await rejectsCode(update(owner.id, third, fields), 'P0002', 'edit after unlink')
  await rejectsCode(submit(owner.id, artist), 'P0002', 'submit after unlink')

  console.log(`artwork submission checks passed: ${checks}`)
} finally {
  await db.query('delete from artists where id = any($1::uuid[])', [[artist, hiddenArtist]])
  for (const id of userIds) await service.auth.admin.deleteUser(id)
  await db.end()
}
