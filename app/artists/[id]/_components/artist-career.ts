/**
 * 작가 소개(bio) 글을 '소개 문단' 과 '경력 연보' 로 나눈다.
 *
 * DB 의 bio 는 대부분 한 줄에 한 경력을 적은 목록이다 — "제10회(2013) 대한민국 동양서예대전 특선".
 * 그대로 문단으로 찍으면 연도가 묻혀 읽히지 않는다. 연도와 경력 낱말이 함께 있는 줄만 연보로
 * 옮기고, 나머지(산문 소개)는 문단으로 둔다. 1952年…生， 같은 산문 줄은 연보로 옮기지 않는다.
 */

export interface CareerEntry {
  year: number | null
  text: string
}

export interface ArtistCareer {
  paragraphs: string[]
  entries: CareerEntry[]
}

const YEAR = /(?<!\d)((?:19|20)\d{2})(?!\d)/
const CAREER_WORD =
  /회|展|전|賞|상|선|출품|수상|초대|위원|회원|역임|졸업|수료|개인전|강사|협회|대회|공모/
/** 영어 소개(bio_en)의 경력 낱말 — 'Special Award, 2013 National Calligraphy Exhibition' */
const CAREER_WORD_EN =
  /\b(?:exhibitions?|awards?|prizes?|competitions?|contests?|selected|grand|special|members?|judges?|jurors?|graduated?|solo|invited|biennale|director|president|instructor)\b/i
/**
 * 공개 소개에서만 쓰는 학력·직함 끝말 — 줄이 이 낱말로 끝날 때만 경력으로 본다
 * ('연세대학교 산업대학원 건축공학 석사', '○○사무소 대표 건축사').
 * 연보 나누기(isCareerLine)에는 쓰지 않는다 — 로그인한 화면의 소개 배치를 바꾸지 않게.
 */
const CAREER_WORD_PROFILE =
  /(?:대학교|대학원|대학|학교|학원|석사|박사|학사|연수|수료|졸업|전공|대표|원장|교수|회장|이사|소장|관장|단장|위원장|건축사|사무소|연구소|서실)(?:\s*\([^)]*\))?$/
const hasCareerWord = (line: string) => CAREER_WORD.test(line) || CAREER_WORD_EN.test(line)
const BULLET = /^[•·∙▪◦○●\-–—*]\s*/
/** 산문 문장 중간에서 끊긴 줄(쉼표로 끝남)은 연보가 아니다 */
const PROSE_TAIL = /[，,、]$/
const MAX_ENTRY_LENGTH = 140

function yearOf(text: string): number | null {
  const match = text.match(YEAR)
  return match ? Number(match[1]) : null
}

/** "제10회(2013) 대전" → "제10회 대전" — 연도는 왼쪽 칸에 따로 적는다 */
function withoutYearParen(text: string): string {
  return text
    .replace(/\(\s*(?:19|20)\d{2}\s*\)/, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function isCareerLine(line: string): boolean {
  if (line.length > MAX_ENTRY_LENGTH || PROSE_TAIL.test(line)) return false
  if (BULLET.test(line)) return true
  // 연보로 나누는 것은 한글·한자 경력 낱말만 — 영어 낱말을 넣으면 로그인한 화면의 영문 소개 순서가 바뀐다
  return YEAR.test(line) && CAREER_WORD.test(line)
}

const SENTENCE_END = /[.。!?！？]$/
const SHORT_ITEM = 60

/**
 * 공개 소개에서 뺄 경력 항목 — 연보 줄에 더해, 연도 없이 한 줄로 적은 학력·수상·직함
 * ('고려대학교 경영대학원 수료'). 문장 부호로 끝나는 산문은 소개로 둔다.
 * nextIsCareer 는 같은 문단의 다음 줄을 경력으로 뺐는지(마지막 줄이면 true) — 학력·직함 끝말만
 * 걸린 줄이 소개 문장으로 이어지면 남긴다. 호출하는 쪽이 아래 줄부터 판정해 넘긴다.
 */
export function isCareerItem(line: string, nextIsCareer = true): boolean {
  if (isCareerLine(line)) return true
  if (SENTENCE_END.test(line) || PROSE_TAIL.test(line)) return false
  const shortOrDated =
    line.length <= SHORT_ITEM || (YEAR.test(line) && line.length <= MAX_ENTRY_LENGTH)
  // 수상·전시·직위 낱말(한글·한자·영어) — '…특선했다' 처럼 서술형이어도 경력이다
  if (hasCareerWord(line)) return shortOrDated
  // 학위·직함으로 끝나는 한국어 명사형 항목만 — '대학에서 처음 붓을 잡고' 같은 소개 문장은 남긴다.
  // 다음 줄이 경력 항목이 아니면 줄바꿈된 소개 문장('어릴 때 다니던 학교' + '근처에서…')으로 보고 남긴다
  if (!CAREER_WORD_PROFILE.test(line) || !shortOrDated) return false
  return nextIsCareer
}

function toEntry(raw: string): CareerEntry {
  const text = raw.replace(BULLET, '').trim()
  return { year: yearOf(text), text: withoutYearParen(text) || text }
}

export function parseArtistCareer(
  bio: string | null | undefined,
  extras: { awards?: string[] | null; exhibitions?: string[] | null } = {}
): ArtistCareer {
  const paragraphs: string[] = []
  const careerLines: string[] = []
  let buffer: string[] = []

  const flush = () => {
    if (buffer.length > 0) paragraphs.push(buffer.join('\n'))
    buffer = []
  }

  for (const rawLine of (bio ?? '').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      flush()
      continue
    }
    if (isCareerLine(line)) {
      flush()
      careerLines.push(line)
    } else {
      buffer.push(line)
    }
  }
  flush()

  // 경력처럼 보이는 줄이 하나뿐이면 연보를 따로 세우지 않는다 — 문단 속 한 문장일 가능성이 크다
  const [lone] = careerLines
  if (careerLines.length === 1 && lone) {
    paragraphs.push(lone)
    careerLines.length = 0
  }

  const listed = [...(extras.awards ?? []), ...(extras.exhibitions ?? [])]
    .map(item => item.trim())
    .filter(Boolean)

  return {
    paragraphs,
    entries: [...careerLines, ...listed].map(toEntry),
  }
}
