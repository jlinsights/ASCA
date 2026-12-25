'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import './asca-abbr.css'

export const ASCA_FULL_NAME = 'The Asian Society of Calligraphic Arts'

/**
 * 본문의 약칭 "ASCA" — 정식 명칭을 말풍선으로 보여 준다.
 * PC 는 마우스를 올리면, 휴대폰은 누르면, 키보드는 포커스로 뜬다. 어느 경우든 Esc 로 닫힌다(WCAG 1.4.13).
 * 보이는지는 한 곳(shown)에서 정하고 aria-expanded 도 그 값을 쓴다 — CSS :hover·:focus 로 따로 띄우지 않는다.
 * 브라우저 기본 title 툴팁은 쓰지 않는다 — 말풍선과 겹쳐 두 번 뜬다.
 */
export function AscaAbbr() {
  const [pinned, setPinned] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  // Esc 로 닫은 뒤에는 포인터가 나가거나 포커스가 빠질 때까지 다시 띄우지 않는다
  const [dismissed, setDismissed] = useState(false)
  const shown = (pinned || hovered || focused) && !dismissed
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
    if (!shown) return
    keepInView()
    const closeOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setPinned(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setPinned(false)
      setDismissed(true)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [shown, keepInView])

  return (
    <span
      ref={rootRef}
      className='asca-abbr'
      data-open={shown ? 'true' : undefined}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={event => {
        if (event.pointerType !== 'mouse') return
        setHovered(false)
        setDismissed(false)
      }}
    >
      <button
        type='button'
        className='asca-abbr__term'
        aria-expanded={shown}
        aria-describedby={tipId}
        onFocus={event => setFocused(isKeyboardFocus(event.currentTarget))}
        onBlur={() => {
          setFocused(false)
          setPinned(false)
          setDismissed(false)
        }}
        onClick={() => {
          // 지금 보이는지를 기준으로 뒤집는다 — 포커스·hover 로 열린 말풍선도 같은 단추로 닫힌다
          if (shown) {
            setPinned(false)
            setDismissed(true)
          } else {
            setDismissed(false)
            setPinned(true)
          }
        }}
      >
        <abbr>ASCA</abbr>
      </button>
      <span ref={tipRef} id={tipId} role='tooltip' className='asca-abbr__tip' lang='en'>
        {ASCA_FULL_NAME}
      </span>
    </span>
  )
}

/** 키보드로 온 포커스만 말풍선을 띄운다 — 마우스·손가락 포커스는 hover·누르기가 맡는다 */
function isKeyboardFocus(element: HTMLElement): boolean {
  try {
    return element.matches(':focus-visible')
  } catch {
    return true
  }
}
