// 작품의 원문·출처·해석 — DB 에 값이 있는 칸만 낸다. 비어 있으면 칸 자체를 숨기고, 지어내거나 번역해 채우지 않는다.

export interface ArtworkTextSource {
  title_hanja: string | null
  source_text: string | null
  seal_description: string | null
  transcription: string | null
  interpretation: string | null
}

export interface ArtworkTextRow {
  term: string
  detail: string
}

const clean = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

/** 짧은 사실 줄(표에 들어간다) */
export function artworkTextFacts(artwork: ArtworkTextSource): ArtworkTextRow[] {
  return [
    { term: '한자 제목', detail: clean(artwork.title_hanja) },
    { term: '출처', detail: clean(artwork.source_text) },
    { term: '낙관', detail: clean(artwork.seal_description) },
  ].filter((row): row is ArtworkTextRow => row.detail !== null)
}

/** 긴 글(원문·해석) — 따로 단락으로 낸다 */
export function artworkTextBlocks(artwork: ArtworkTextSource): ArtworkTextRow[] {
  return [
    { term: '원문', detail: clean(artwork.transcription) },
    { term: '해석', detail: clean(artwork.interpretation) },
  ].filter((row): row is ArtworkTextRow => row.detail !== null)
}
