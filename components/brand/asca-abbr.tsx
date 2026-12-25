'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import './asca-abbr.css'

export const ASCA_FULL_NAME = 'The Asian Society of Calligraphic Arts'

/**
 * 본문의 약칭 "ASCA" — 정식 명칭을 말풍선으로 보여 준다.
 * PC 는 마우스를 올리면(CSS :hover), 휴대폰은 누르면(open 상태) 뜬다. 키보드는 포커스로 뜬다.
 * 브라우저 기본 title 툴팁은 쓰지 않는다 — 말풍선과 겹쳐 두 번 뜬다.
 */
export function AscaAbbr() {
  const [open, setOpen] = useState(false)
  const tipId = useId()
  const rootRef = useRef<HTMLSpanElement>(null)
  const tipRef = useRef<HTMLSpanElement>(null)

  // 말풍선이 화면 가장자리에 잘리지 않게 좌우로 민다 — 휴대폰에서 줄 맨 앞·끝의 ASCA.
  // 말풍선의 getBoundingClientRect 는 transform 전환 중의 값이라 쓰지 않는다 — 단어 위치와 말풍선 너비로 계산한다
  const keepInView = useCallback(() => {
    const root = rootRef.current
    const tip = tipRef.current
    if (!root || !tip) return
    const word = root.getBoundingClientRect()
    const width = tip.offsetWidth
    const margin = 8
    const left = word.left + word.width / 2 - width / 2
    const right = left + width
    const viewport = document.documentElement.clientWidth
    const shift =
      left < margin ? margin - left : right > viewport - margin ? viewport - margin - right : 0
    root.style.setProperty('--asca-shift', `${Math.round(shift)}px`)
  }, [])

  useEffect(() => {
    if (!open) return
    keepInView()
    const closeOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, keepInView])

  return (
    <span
      ref={rootRef}
      className='asca-abbr'
      data-open={open ? 'true' : undefined}
      onPointerEnter={keepInView}
      onFocus={keepInView}
    >
      <button
        type='button'
        className='asca-abbr__term'
        aria-expanded={open}
        aria-describedby={tipId}
        onClick={() => setOpen(value => !value)}
      >
        <abbr>ASCA</abbr>
      </button>
      <span ref={tipRef} id={tipId} role='tooltip' className='asca-abbr__tip' lang='en'>
        {ASCA_FULL_NAME}
      </span>
    </span>
  )
}
