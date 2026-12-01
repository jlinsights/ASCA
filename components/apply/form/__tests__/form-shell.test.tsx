import { fireEvent, render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { FormShell } from '../form-shell'

function renderShell(props: {
  waiting?: boolean
  step?: number
  failed?: string
  receipt?: string
}) {
  const onNext = jest.fn()
  const onSubmit = jest.fn()
  render(
    <LanguageProvider>
      <FormShell
        title='양식'
        steps={['하나', '둘']}
        step={props.step ?? 0}
        status={
          props.failed
            ? { state: 'failed', code: props.failed, applicationId: props.receipt }
            : { state: 'idle' }
        }
        waiting={props.waiting}
        onNext={onNext}
        onBack={jest.fn()}
        onSubmit={onSubmit}
        onJump={jest.fn()}
      >
        <input aria-label='칸' />
      </FormShell>
    </LanguageProvider>
  )
  return { onNext, onSubmit }
}

describe('FormShell — 첨부 업로드 중', () => {
  it('올리는 동안 다음 버튼을 막고, Enter 로 보내도 넘어가지 않는다', () => {
    const { onNext } = renderShell({ waiting: true })
    const next = screen.getByRole('button', { name: /다음/ })
    expect(next).toBeDisabled()
    fireEvent.submit(next.closest('form')!)
    expect(onNext).not.toHaveBeenCalled()
  })

  it('마지막 단계에서도 올리는 동안은 보내지 않는다', () => {
    const { onSubmit } = renderShell({ waiting: true, step: 1 })
    fireEvent.submit(screen.getByRole('button', { name: /보내기|신청/ }).closest('form')!)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('업로드가 끝나면 다음으로 넘어간다', () => {
    const { onNext } = renderShell({ waiting: false })
    fireEvent.click(screen.getByRole('button', { name: /다음/ }))
    expect(onNext).toHaveBeenCalledTimes(1)
  })
})

describe('FormShell — 보내기 실패 안내', () => {
  it('메일 결과가 불확실하면 이미 전달됐을 수 있다고 알려 중복 접수를 막는다', () => {
    renderShell({ failed: 'MAIL_UNCERTAIN' })
    expect(screen.getByRole('alert')).toHaveTextContent('이미 전달됐을 수 있습니다')
  })

  it('불확실한 실패에 접수 번호가 오면 사무국에 댈 수 있게 보여 준다', () => {
    renderShell({ failed: 'MAIL_UNCERTAIN', receipt: 'epTESTRECEIPT' })
    expect(screen.getByText('epTESTRECEIPT')).toBeInTheDocument()
  })

  it('다른 실패는 일반 안내다', () => {
    renderShell({ failed: 'MAIL_FAILED' })
    expect(screen.getByRole('alert')).not.toHaveTextContent('이미 전달됐을 수 있습니다')
  })
})
