'use client'
import { useState, useCallback, useRef } from 'react'

interface Props {
  value?: string | null
  onChange: (dataUrl: string | null) => void
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/x-icon', 'image/vnd.microsoft.icon', 'image/svg+xml', 'image/webp']
const MAX_SIZE = 1024 * 1024 // 1MB

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function FaviconUpload({ value, onChange }: Props) {
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    setError(null)
    const isIco = file.name.toLowerCase().endsWith('.ico')
    if (!isIco && !ACCEPTED_TYPES.includes(file.type)) {
      setError('يُسمح فقط بالصور (PNG, JPG, ICO, SVG, WebP)')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('حجم الملف كبير جداً — الحد الأقصى 1 ميجابايت')
      return
    }
    try {
      const dataUrl = await readAsDataUrl(file)
      onChange(dataUrl)
    } catch {
      setError('فشل قراءة الملف')
    }
  }, [onChange])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-gray-700">أيقونة الموقع (Favicon)</p>

      {value ? (
        <div className="flex items-start gap-4">
          <div className="relative bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-center" style={{ minWidth: 70, minHeight: 70 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Favicon" className="object-contain w-10 h-10" />
          </div>
          <div className="space-y-2">
            <p className="text-xs text-green-600 font-medium flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              تم تحميل الأيقونة
            </p>
            <button
              type="button"
              onClick={() => { onChange(null); setError(null); if (inputRef.current) inputRef.current.value = '' }}
              className="text-xs text-red-500 hover:text-red-700 underline"
            >
              حذف واستبدال
            </button>
          </div>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
            dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/x-icon,image/svg+xml,image/webp,.ico"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
          />
          <svg className="w-8 h-8 text-gray-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm text-gray-500">اسحب الأيقونة هنا أو <span className="text-blue-500 underline">انقر للاختيار</span></p>
          <p className="text-xs text-gray-400 mt-1">PNG · JPG · ICO · SVG — يُفضّل مقاس مربع (32×32 أو 64×64)</p>
        </label>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          {error}
        </div>
      )}

      <p className="text-xs text-gray-400">
        تُحفظ الأيقونة مباشرة في قاعدة البيانات وتظهر في تبويب المتصفح بعد الحفظ
      </p>
    </div>
  )
}
