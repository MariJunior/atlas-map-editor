import { useEffect, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import type { Picture } from '../../entities/map/model'
const limit = 8 * 1024 * 1024
const formats = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'image/avif',
  'image/gif',
]
export function https(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
async function download(value: string, signal: AbortSignal) {
  if (!https(value)) throw Error('Нужна публичная HTTPS-ссылка')
  let url = value
  if (/^(disk\.yandex\.(ru|com)|yadi\.sk)$/.test(new URL(url).hostname)) {
    const result = await fetch(
      'https://cloud-api.yandex.net/v1/disk/public/resources/download?public_key=' +
        encodeURIComponent(url),
      { signal },
    )
    if (!result.ok) throw Error('Проверьте доступ к файлу на Диске')
    url = (await result.json()).href
    if (!https(url)) throw Error('Диск не вернул ссылку на изображение')
  }
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok || !response.body) throw Error('Изображение недоступно')
  const reader = response.body.getReader(),
    chunks: Uint8Array<ArrayBuffer>[] = []
  let length = 0
  while (true) {
    const chunk = await reader.read()
    if (chunk.done) break
    length += chunk.value.byteLength
    if (length > limit) {
      await reader.cancel()
      throw Error('Максимальный размер файла — 8 МБ')
    }
    chunks.push(new Uint8Array(chunk.value))
  }
  return new Blob(chunks, { type: response.headers.get('content-type')?.split(';')[0] ?? '' })
}
const downloads = new Map<string, Promise<Blob>>()
async function resolveImage(value: Picture) {
  if (value instanceof Blob) return value
  if (!downloads.has(value)) {
    if (downloads.size >= 12) downloads.delete(downloads.keys().next().value!)
    downloads.set(
      value,
      download(value, AbortSignal.timeout(15000)).catch((error) => {
        downloads.delete(value)
        throw error
      }),
    )
  }
  return downloads.get(value)!
}
export async function validateImage(value: Picture) {
  const blob = await resolveImage(value)
  if (!formats.includes(blob.type) || blob.size > limit)
    throw Error('Нужен файл изображения до 8 МБ')
  const src = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
  } finally {
    URL.revokeObjectURL(src)
  }
}
export function PictureView({ value, alt }: { value: Picture; alt: string }) {
  const [src, set] = useState<string>()
  useEffect(() => {
    let live = true,
      url = ''
    set(undefined)
    if (value === '/workshop.svg') {
      set(value)
      return
    }
    resolveImage(value).then(
      (blob) => {
        if (live) {
          url = URL.createObjectURL(blob)
          set(url)
        }
      },
      () => {
        if (live) set('')
      },
    )
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [value])
  return src ? (
    <img src={src} alt={alt} draggable={false} onError={() => set('')} />
  ) : src === '' ? (
    <small>Нет доступа</small>
  ) : null
}
export function ImageUploader({
  label,
  value,
  onChange,
}: {
  label: string
  value?: Picture
  onChange: (v?: Picture) => void
}) {
  const [message, set] = useState(''),
    [link, update] = useState('')
  const token = useRef(0),
    latest = useRef(onChange)
  useEffect(() => {
    latest.current = onChange
  }, [onChange])
  useEffect(
    () => () => {
      token.current++
    },
    [],
  )
  async function apply(next?: Picture) {
    const id = ++token.current
    if (!next) {
      onChange()
      set('')
      return
    }
    set('Проверяем файл…')
    try {
      await validateImage(next)
      if (token.current === id) {
        latest.current(next)
        set('')
        update('')
      }
    } catch (error) {
      if (token.current === id)
        set(
          error instanceof TypeError
            ? 'Проверьте ссылку и разрешение CORS'
            : error instanceof DOMException
              ? 'Не удалось прочитать изображение'
              : (error as Error).message,
        )
    }
  }
  return (
    <details
      className="upload"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (e.dataTransfer.files[0]) void apply(e.dataTransfer.files[0])
      }}
    >
      <summary>
        <Upload /> {label}
      </summary>
      <div className="stack mt-3">
        {value && (
          <>
            <PictureView value={value} alt="Предпросмотр" />
            <button onClick={() => void apply()}>Удалить изображение</button>
          </>
        )}
        <label>
          Выберите или перетащите файл до 8 МБ
          <input
            type="file"
            accept={formats.join(',')}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void apply(file)
              e.target.value = ''
            }}
          />
        </label>
        <input
          aria-label="Ссылка на изображение"
          placeholder="HTTPS или Яндекс Диск"
          value={link}
          onChange={(e) => update(e.target.value)}
        />
        <button className="soft" disabled={!link.trim()} onClick={() => void apply(link.trim())}>
          Загрузить по ссылке
        </button>
        <small role="status">{message}</small>
      </div>
    </details>
  )
}
