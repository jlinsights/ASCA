import './english-title.css'

export { englishSubtitle } from '@/lib/utils/english-subtitle'

/**
 * 전시·공모·작품 이름 아래의 작은 영문 표기. 한국어 제목보다 작고 옅게 둔다 —
 * 영어가 한국어를 누르지 않게(2026-12-25 벤치마킹 1항).
 */
export function EnglishTitle({ text, className }: { text?: string; className?: string }) {
  if (!text) return null
  return (
    <p lang='en' className={['asca-title-en', className].filter(Boolean).join(' ')}>
      {text}
    </p>
  )
}
