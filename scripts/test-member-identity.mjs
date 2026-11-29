/** Real RLS/RPC regression suite. Fake fixtures in a disposable LOCAL transaction only. */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import pg from 'pg'

const local = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
}))
if (!/^postgresql:\/\/postgres:postgres@127\.0\.0\.1:/.test(local.DB_URL)) throw Error('Local DB required')
const db = new pg.Client({ connectionString: local.DB_URL })
await db.connect()
const [owner, other, ambiguous, unverified, superUser, moderator] = Array.from({length: 6}, () => randomUUID())
const artists = Array.from({length: 5}, () => randomUUID())
let checks = 0
async function asUser(id, query, params = [], aal = 'aal1') {
  await db.query('savepoint identity_case')
  try {
    await db.query('set local role authenticated')
    await db.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({sub:id, email:`${id}@example.test`, aal, is_anonymous:false})])
    return (await db.query(query, params)).rows
  } finally {
    // Recover permission failures as well as successful statements.
    await db.query('rollback to savepoint identity_case')
    await db.query('release savepoint identity_case')
  }
}
async function denied(id, query, params = [], aal = 'aal1') {
  await assert.rejects(asUser(id,query,params,aal), e => e.code === '42501'); checks++
}
try {
  await db.query('begin')
  for (const id of [owner,other,ambiguous,unverified,superUser,moderator]) {
    await db.query(`insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
      values($1,$2,$3,'{"role":"super_admin"}')`, [id,`${id}@example.test`,id===unverified?null:new Date()])
  }
  await db.query("update account_profiles set role='super_admin' where id=$1 and role='member'", [superUser])
  await db.query("update account_profiles set role='admin' where id=$1 and role='member'", [moderator])
  for (const [i,id] of artists.entries()) {
    await db.query("insert into artists(id,name,membership_type) values($1,'Identity fixture','준회원')",[id])
    const email = i===0 ? ` ${owner}@EXAMPLE.TEST ` : i<3 ? `${ambiguous}@example.test` : i===3 ? `${unverified}@example.test` : `${other}@example.test`
    await db.query('insert into artist_contacts(artist_id,email) values($1,$2)',[id,email])
  }
  assert.equal((await db.query('select role from account_profiles where id=$1',[owner])).rows[0].role,'member'); checks++
  // asUser rolls back writes: establish a successful automatic link in a scoped
  // role block explicitly when later cases depend on its persisted result.
  await db.query('set local role authenticated')
  await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:owner,email:`${owner}@example.test`,aal:'aal1'})])
  assert.equal((await db.query('select ensure_my_artist_link() as linked')).rows[0].linked,true); checks++
  await db.query('reset role')
  assert.deepEqual((await asUser(owner,'select * from get_my_artist_ids()')).map(a=>a.artist_id),[artists[0]]); checks++
  for (const id of [ambiguous,unverified,superUser]) {
    assert.equal((await asUser(id,'select ensure_my_artist_link() as linked'))[0].linked,false); checks++
  }
  await denied(owner,'select claimed_by_user_id,dues_status from artists')
  await denied(owner,'select email from artist_contacts')
  await denied(owner,"update account_profiles set role='super_admin' where id=$1",[owner])
  await denied(owner,"update artists set visibility='public' where id=$1",[artists[0]])
  await denied(owner,'update artists set claimed_by_user_id=$1 where id=$2',[other,artists[0]])
  assert.equal((await asUser(owner,"update artists set bio='Own text' where id=$1 returning id",[artists[0]])).length,1); checks++
  assert.equal((await asUser(other,"update artists set bio='Stolen' where id=$1 returning id",[artists[0]])).length,0); checks++
  await denied(owner,'select * from admin_find_accounts($1)',[`${other}@example.test`])
  await denied(superUser,'select admin_set_artist_link($1,$2,$3)',[artists[0],other,owner])
  await denied(moderator,'select admin_set_artist_link($1,$2,$3)',[artists[0],other,owner],'aal2')
  assert.equal((await asUser(superUser,"update artists set bio='Super User text' where id=$1 returning id",[artists[0]],'aal2')).length,1); checks++
  assert.equal((await asUser(superUser,'select admin_set_artist_link($1,$2,$3) as linked',[artists[0],other,null],'aal2'))[0].linked,false); checks++
  assert.equal((await asUser(superUser,'select admin_set_artist_link($1,$2,$3) as linked',[artists[0],other,owner],'aal2'))[0].linked,true); checks++
  // Persist unlink, then prove login cannot silently undo it.
  await db.query('set local role authenticated')
  await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:superUser,email:`${superUser}@example.test`,aal:'aal2'})])
  assert.equal((await db.query('select admin_set_artist_link($1,null,$2) as linked',[artists[0],owner])).rows[0].linked,true); checks++
  await db.query('reset role')
  assert.equal((await asUser(owner,'select ensure_my_artist_link() as linked'))[0].linked,false); checks++
  assert.equal((await asUser(owner,"update artists set bio='Revoked' where id=$1 returning id",[artists[0]])).length,0); checks++
  // anon cannot call identity or linking functions, even with guessed IDs.
  for (const signature of ['ensure_my_artist_link()','get_my_artist_ids()','admin_find_accounts(text)','admin_artist_link(uuid)','admin_set_artist_link(uuid,uuid,text)']) {
    const row=(await db.query("select has_function_privilege('anon',$1,'execute') as allowed",[`public.${signature}`])).rows[0]
    assert.equal(row.allowed,false); checks++
  }
  console.log(`Member identity: ${checks} checks passed (verified email, ambiguity, RLS, MFA, stale link, unlink).`)
} finally {
  await db.query('rollback')
  await db.end()
}
