// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Search } from '../src/features/place-search/Search'
import { validateImage } from '../src/shared/ui/ImageUploader'
import { MarkerEditor } from '../src/features/marker-editor/Marker'
import { example } from '../src/entities/map/model'
afterEach(cleanup)
it('swaps manual coordinates without calling the API', async () => {
  const pick = vi.fn(),
    fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  render(<Search goal="Центр" onPick={pick} />)
  const input = screen.getByRole('combobox')
  fireEvent.change(input, { target: { value: '120, 55' } })
  await userEvent.click(screen.getByText('Широта, долгота'))
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(pick).toHaveBeenCalledWith({ lat: 55, lon: 120, source: 'manual' })
  expect(fetcher).not.toHaveBeenCalled()
})
it('keeps stale suggestions out of a newer session', async () => {
  let finish!: (r: Response) => void
  const pending = new Promise<Response>((resolve) => {
    finish = resolve
  })
  const request = vi.fn(() => pending)
  vi.stubGlobal('fetch', request)
  render(<Search goal="Центр" onPick={vi.fn()} />)
  const input = screen.getByRole('combobox')
  fireEvent.change(input, { target: { value: 'Парк' } })
  await waitFor(() => expect(request).toHaveBeenCalledOnce())
  fireEvent.change(input, { target: { value: '59 30' } })
  finish(Response.json([{ title: 'stale' }]))
  await new Promise((r) => setTimeout(r, 10))
  expect(screen.queryByText('stale')).toBeNull()
})
it('offers a library of icons', async () => {
  const change = vi.fn()
  render(<MarkerEditor style={example().markers[0].style} onChange={change} />)
  await userEvent.click(screen.getByText(/Все 36/))
  await userEvent.click(screen.getByLabelText('Велосипед'))
  expect(change).toHaveBeenCalledWith(expect.objectContaining({ icon: 'bike' }))
})
it('rejects invalid files and insecure links', async () => {
  await expect(validateImage(new Blob(['bad'], { type: 'text/plain' }))).rejects.toThrow()
  await expect(validateImage('http://example.org')).rejects.toThrow()
})
