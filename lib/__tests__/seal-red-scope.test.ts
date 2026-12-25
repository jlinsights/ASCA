import { readFileSync, readdirSync, statSync } from 'fs'
import { join, relative, sep } from 'path'

// 낙관 빨강은 실제 낙관(도장)에만 쓴다(2026-12-25 결정). 장식·강조는 금색·남색 강조색,
// 오류·경고는 오류 전용 색(--destructive, --ap-error)을 쓴다. 이 목록 밖에서 낙관 빨강이
// 다시 쓰이면 실패한다. 새 낙관 자리가 생기면 여기에 파일을 더한다.
const SEAL_RED = /--seal-red|--ap-seal|--mb-seal|--ac-seal|terra-red/
const ALLOWED = new Set([
  'app/globals.css', // 토큰 정의
  'app/brand/brand.css', // .brand-seal
  'app/artists/[id]/_components/artist-hero.css', // 작가 낙관
  'components/home/home.css', // .asca-hero__seal
  'components/about/about.css', // .ab-hero__seal
  'components/auth/auth.css', // .asca-auth__seal, 계정 아바타 낙관
  'components/gallery/ZoomableImageViewer.tsx', // 작품 확대 보기의 낙관 영역 테두리
])
const ROOTS = ['app', 'components', 'lib']

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path)
    return /\.(css|ts|tsx)$/.test(name) ? [path] : []
  })
}

describe('낙관 빨강 사용 범위', () => {
  it('실제 낙관 자리 밖에서 낙관 빨강을 쓰지 않는다', () => {
    const root = process.cwd()
    const files = ROOTS.flatMap(dir => sourceFiles(join(root, dir)))
    expect(files.length).toBeGreaterThan(100)
    const offenders = files
      // ALLOWED uses '/' separators; normalise so Windows paths match too.
      .map(file => relative(root, file).split(sep).join('/'))
      .filter(file => !ALLOWED.has(file))
      .filter(file => SEAL_RED.test(readFileSync(join(root, file), 'utf8')))
    expect(offenders).toEqual([])
  })
})
