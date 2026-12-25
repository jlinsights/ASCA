import { fireEvent, render, screen } from '@testing-library/react'
import { ASCA_FULL_NAME } from '../asca-abbr'
import { withAscaAbbr } from '../with-asca-abbr'

// jsdom 에는 PointerEvent 가 없어 pointerType 이 사라진다 — 마우스·손가락을 가르는 시험에 필요한 만큼만 채운다
beforeAll(() => {
  if (typeof window.PointerEvent === 'undefined') {
    class TestPointerEvent extends MouseEvent {
      pointerType: string
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init)
        this.pointerType = init.pointerType ?? ''
      }
    }
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: TestPointerEvent })
  }
})

function renderText(text: string) {
  return render(<p data-testid='p'>{withAscaAbbr(text)}</p>)
}

describe('withAscaAbbr', () => {
  it('본문의 약칭 ASCA 를 말풍선 단추로 감싸고 글은 그대로 둔다', () => {
    renderText('ASCA mounts works by hand. ASCA’s board decides.')
    expect(screen.getAllByRole('button', { name: 'ASCA' })).toHaveLength(2)
    expect(screen.getByTestId('p')).toHaveTextContent(
      `ASCA${ASCA_FULL_NAME} mounts works by hand. ASCA${ASCA_FULL_NAME}’s board decides.`
    )
  })

  it('정식 명칭 바로 뒤 "(ASCA)" 는 감싸지 않는다', () => {
    renderText('The Asian Society of Calligraphic Arts (ASCA) is based in Korea.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('국문 "동양서예협회(ASCA)" 처럼 영문 정식 명칭이 없으면 감싼다', () => {
    renderText('사단법인 동양서예협회(ASCA)는 예술문화단체입니다.')
    expect(screen.getByRole('button', { name: 'ASCA' })).toBeInTheDocument()
  })

  it('다른 낱말 속 ASCA 나 문자열이 아닌 값은 건드리지 않는다', () => {
    expect(withAscaAbbr('MASCARA ASCAP')).toBe('MASCARA ASCAP')
    const node = <strong>ASCA</strong>
    expect(withAscaAbbr(node)).toBe(node)
  })
})

describe('AscaAbbr 말풍선', () => {
  it('정식 명칭을 설명으로 연결해 화면 낭독기도 읽는다', () => {
    renderText('ASCA website')
    const button = screen.getByRole('button', { name: 'ASCA' })
    expect(button).toHaveAccessibleDescription(ASCA_FULL_NAME)
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveAttribute('lang', 'en')
  })

  it('누르면 열리고, 다시 누르거나 바깥을 누르거나 Esc 로 닫힌다', () => {
    const { container } = renderText('ASCA website')
    const root = container.querySelector('.asca-abbr')!
    const button = screen.getByRole('button', { name: 'ASCA' })

    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(root).toHaveAttribute('data-open', 'true')

    fireEvent.click(button)
    expect(root).not.toHaveAttribute('data-open')

    fireEvent.click(button)
    fireEvent.pointerDown(document.body)
    expect(root).not.toHaveAttribute('data-open')

    fireEvent.click(button)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('말풍선 안을 눌러도 닫히지 않는다', () => {
    renderText('ASCA website')
    const button = screen.getByRole('button', { name: 'ASCA' })
    fireEvent.click(button)
    fireEvent.pointerDown(screen.getByRole('tooltip'))
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('화면 왼쪽 끝의 ASCA 는 말풍선을 안쪽으로 민다(전환 중 위치가 아니라 단어 위치로 계산)', () => {
    const { container } = renderText('ASCA website')
    const root = container.querySelector<HTMLElement>('.asca-abbr')!
    const tip = screen.getByRole('tooltip', { hidden: true })
    jest.spyOn(root, 'getBoundingClientRect').mockReturnValue({ left: 20, width: 44 } as DOMRect)
    Object.defineProperty(tip, 'offsetWidth', { configurable: true, value: 243 })
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      value: 375,
    })
    fireEvent.click(screen.getByRole('button', { name: 'ASCA' }))
    // 단어 가운데 42px − 말풍선 절반 121.5px = −79.5px → 여백 8px 까지 88px 민다
    expect(root.style.getPropertyValue('--asca-shift')).toBe('88px')
  })

  it('마우스를 올리면 뜨고 Esc 로 닫히며, 나갔다 다시 올리면 또 뜬다', () => {
    const { container } = renderText('ASCA website')
    const root = container.querySelector<HTMLElement>('.asca-abbr')!
    const button = screen.getByRole('button', { name: 'ASCA' })
    fireEvent.pointerEnter(root, { pointerType: 'mouse' })
    expect(button).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(root).not.toHaveAttribute('data-open')
    fireEvent.pointerLeave(root, { pointerType: 'mouse' })
    fireEvent.pointerEnter(root, { pointerType: 'mouse' })
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('손가락이 닿는 것(touch)은 hover 로 치지 않는다', () => {
    const { container } = renderText('ASCA website')
    fireEvent.pointerEnter(container.querySelector('.asca-abbr')!, { pointerType: 'touch' })
    expect(screen.getByRole('button', { name: 'ASCA' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('키보드 포커스로 뜨고 포커스가 남아 있어도 Esc 로 닫힌다', () => {
    renderText('ASCA website')
    const button = screen.getByRole('button', { name: 'ASCA' })
    jest.spyOn(button, 'matches').mockImplementation(selector => selector === ':focus-visible')
    fireEvent.focus(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.blur(button)
    fireEvent.focus(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('키보드 포커스로 열린 말풍선은 같은 단추를 다시 눌러 닫고, 또 누르면 연다', () => {
    renderText('ASCA website')
    const button = screen.getByRole('button', { name: 'ASCA' })
    jest.spyOn(button, 'matches').mockImplementation(selector => selector === ':focus-visible')
    fireEvent.focus(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })
})
