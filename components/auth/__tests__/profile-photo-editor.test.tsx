import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ProfilePhotoEditor } from '../profile-photo-editor'
jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}))

it('clears old pixels, paints an opaque background and stays busy until the current crop is encoded', async () => {
  const context = { clearRect: jest.fn(), fillRect: jest.fn(), drawImage: jest.fn(), fillStyle: '' }
  const getContext = jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as unknown as CanvasRenderingContext2D)
  const callbacks: BlobCallback[] = []
  const toBlob = jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => {
    callbacks.push(callback)
  })
  const originalImage = window.Image
  const originalCreate = URL.createObjectURL,
    originalRevoke = URL.revokeObjectURL
  window.Image = class {
    naturalWidth = 600
    naturalHeight = 800
    src = ''
    decode = async () => {}
  } as unknown as typeof Image
  URL.createObjectURL = jest.fn(() => 'blob:fixture')
  URL.revokeObjectURL = jest.fn()
  const onChange = jest.fn(),
    onBusy = jest.fn()
  try {
    render(<ProfilePhotoEditor onChange={onChange} onBusyChange={onBusy} disabled={false} />)
    fireEvent.change(screen.getByLabelText('profileEditorChoosePhoto'), {
      target: { files: [new File(['fixture'], 'fixture.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(callbacks.length).toBe(1))
    expect(onBusy).toHaveBeenLastCalledWith(true)
    expect(context.clearRect.mock.invocationCallOrder[0]).toBeLessThan(
      context.fillRect.mock.invocationCallOrder[0]!
    )
    expect(context.fillRect.mock.invocationCallOrder[0]).toBeLessThan(
      context.drawImage.mock.invocationCallOrder[0]!
    )
    fireEvent.change(screen.getByLabelText('profileEditorZoom'), { target: { value: '2' } })
    await waitFor(() => expect(callbacks.length).toBe(2))
    act(() => callbacks[0]!(new Blob(['old crop'])))
    expect(onChange).not.toHaveBeenCalled()
    expect(onBusy).toHaveBeenLastCalledWith(true)
    const final = new Blob(['new crop'])
    act(() => callbacks[1]!(final))
    expect(onChange).toHaveBeenLastCalledWith(final)
    expect(onBusy).toHaveBeenLastCalledWith(false)
    let finishDecode!: () => void
    window.Image = class {
      naturalWidth = 600
      naturalHeight = 800
      src = ''
      decode = () =>
        new Promise<void>(resolve => {
          finishDecode = resolve
        })
    } as unknown as typeof Image
    fireEvent.change(screen.getByLabelText('profileEditorChoosePhoto'), {
      target: { files: [new File(['second'], 'second.png', { type: 'image/png' })] },
    })
    expect(screen.getByLabelText('profileEditorZoom')).toBeDisabled()
    await act(async () => {
      finishDecode()
    })
    await waitFor(() => expect(callbacks.length).toBe(3))
    expect(screen.getByLabelText('profileEditorZoom')).not.toBeDisabled()
    act(() => callbacks[2]!(new Blob(['second crop'])))
  } finally {
    getContext.mockRestore()
    toBlob.mockRestore()
    window.Image = originalImage
    URL.createObjectURL = originalCreate
    URL.revokeObjectURL = originalRevoke
  }
})
