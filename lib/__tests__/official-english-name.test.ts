import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { generateOrganizationSchema, generateWebSiteSchema } from '../seo'

// 영문 정식 명칭은 The Asian Society of Calligraphic Arts (ASCA). 옛 표기("Oriental Calligraphy
// Association")가 화면·메타·구조화 데이터로 되돌아오지 않게 막는다(2026-12-25).
// public/webflow(옛 사이트 보관본)와 블로그 본문은 기록이라 검사하지 않는다.
const OLD_NAME = /oriental\s+calligraphy\s+association/i
const ROOTS = ['app', 'components', 'lib/i18n', 'lib/seo', 'lib/content']

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

describe('공식 영문 협회명', () => {
  it('Organization JSON-LD 가 영문 정식 명칭과 약칭을 함께 알린다', () => {
    const org = generateOrganizationSchema()
    expect(org.alternateName).toEqual(
      expect.arrayContaining(['ASCA', 'The Asian Society of Calligraphic Arts (ASCA)'])
    )
    expect(JSON.stringify(org)).not.toMatch(OLD_NAME)
    expect(JSON.stringify(generateWebSiteSchema())).not.toMatch(OLD_NAME)
  })

  it('화면·메타 소스에 옛 영문 표기가 없다', () => {
    const files = ROOTS.flatMap(root => sourceFiles(join(process.cwd(), root)))
    expect(files.length).toBeGreaterThan(50)
    const offenders = files.filter(file => OLD_NAME.test(readFileSync(file, 'utf8')))
    expect(offenders).toEqual([])
  })
})
