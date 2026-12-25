import { artworkTextBlocks, artworkTextFacts } from '../_components/artwork-text'

const empty = {
  title_hanja: null,
  source_text: null,
  seal_description: null,
  transcription: null,
  interpretation: null,
}

describe('작품 원문·출처·해석', () => {
  it('값이 없으면 칸을 내지 않는다 — 비어 있는 내용을 지어내지 않는다', () => {
    expect(artworkTextFacts(empty)).toEqual([])
    expect(artworkTextBlocks({ ...empty, transcription: '   ' })).toEqual([])
  })

  it('있는 값만 순서대로 낸다', () => {
    const artwork = {
      ...empty,
      title_hanja: '法古創新',
      source_text: ' 朴趾源 ',
      interpretation: '옛것을 본받아 새것을 만든다',
    }
    expect(artworkTextFacts(artwork)).toEqual([
      { term: '한자 제목', detail: '法古創新' },
      { term: '출처', detail: '朴趾源' },
    ])
    expect(artworkTextBlocks(artwork)).toEqual([
      { term: '해석', detail: '옛것을 본받아 새것을 만든다' },
    ])
  })
})
