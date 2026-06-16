'use client'
import { useState, useCallback, useRef } from 'react'
import Image from 'next/image'
import { uploadToCloudinary, cld } from '@/lib/utils/cloudinary'

interface RatioCheck {
  width: number
  height: number
  ratio: number
  isGood: boolean
  suggestedRatio: string
  message: string
}

const IDEAL_MIN = 1.5
const IDEAL_MAX = 5

function checkRatio(width: number, height: number): RatioCheck {
  const ratio = width / height
  const isGood = ratio >= IDEAL_MIN && ratio <= IDEAL_MAX
  let suggestedRatio = '3:1'
  let message = ''
  if (!isGood) {
    if (ratio < 1) {
      suggestedRatio = '1:1'
      message = `الصورة عمودية جداً (${width}×${height}). الشعارات تحتاج نسبة أفقية. يُنصح بـ 1:1 أو 3:1`
    } else if (ratio < IDEAL_MIN) {
      suggestedRatio = '2:1'
      message = `النسبة الحالية ${Math.round(ratio * 10) / 10}:1 قريبة جداً من المربع. يُنصح بنسبة 2:1 أو 3:1 للشعار`
    } else {
      suggestedRatio = '4:1'
      message = `الصورة عريضة جداً (${Math.round(ratio * 10) / 10}:1). الحد الأقصى المقبول 5:1. يُنصح بنسبة 4:1`
    }
  }
  return { width, height, ratio, isGood, suggestedRatio, message }
}

function getDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => { URL.revokeObjectURL(url); resolve({ width: img.naturalWidth, height: img.naturalHeight }) }
    img.onerror = reject
    img.src = url
  })
}

// Resize raster images and upload to Cloudinary, returning the secure URL.
// SVGs are read as-is (inline base64) since Cloudinary's unsigned preset typically blocks SVG uploads.
function resizeAndUpload(file: File, maxWidth = 500): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
      return
    }
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let w = img.naturalWidth
      let h = img.naturalHeight
      if (w > maxWidth) {
        h = Math.round(h * maxWidth / w)
        w = maxWidth
      }
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, w, h)
      const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error('toBlob failed')); return }
          uploadToCloudinary(blob, 'elsawy/logo').then(resolve).catch(reject)
        },
        mime,
        0.92
      )
    }
    img.onerror = reject
    img.src = url
  })
}

interface Props {
  value?: string | null
  onChange: (base64: string | null) => void
}

export default function LogoUpload({ value, onChange }: Props) {
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [ratioInfo, setRatioInfo] = useState<RatioCheck | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const processFile = useCallback(async (file: File) => {
    setError(null)
    setRatioInfo(null)
    setPendingFile(null)

    let dims: { width: number; height: number }
    try {
      dims = await getDimensions(file)
    } catch {
      setError('تعذّر قراءة أبعاد الصورة')
      return
    }

    const check = checkRatio(dims.width, dims.height)
    setRatioInfo(check)

    if (!check.isGood) {
      setPendingFile(file)
      return
    }

    setProcessing(true)
    try {
      const url = await resizeAndUpload(file)
      onChange(url)
      setRatioInfo(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل معالجة الصورة')
    } finally {
      setProcessing(false)
    }
  }, [onChange])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('يُسمح فقط بالصور (PNG, JPG, SVG, WebP)')
      return
    }
    processFile(file)
  }, [processFile])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const forceConvert = async () => {
    if (!pendingFile) return
    setProcessing(true)
    setError(null)
    try {
      const url = await resizeAndUpload(pendingFile)
      onChange(url)
      setRatioInfo(null)
      setPendingFile(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل معالجة الصورة')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-gray-700">شعار الموقع (Logo)</p>

      {value ? (
        <div className="flex items-start gap-4">
          <div className="relative bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-center" style={{ minWidth: 180, minHeight: 70 }}>
            <Image src={cld(value, 'f_auto,q_auto,w_320')} alt="Logo" width={160} height={60} className="object-contain max-h-16" unoptimized={value.startsWith('data:')} />
          </div>
          <div className="space-y-2">
            <p className="text-xs text-green-600 font-medium flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              تم تحميل الشعار
            </p>
            <button
              type="button"
              onClick={() => { onChange(null); setRatioInfo(null); setError(null) }}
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
          className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
            dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50'
          }`}
        >
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          {processing ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-gray-500">جاري المعالجة...</span>
            </div>
          ) : (
            <>
              <svg className="w-10 h-10 text-gray-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-sm text-gray-500">اسحب الشعار هنا أو <span className="text-blue-500 underline">انقر للاختيار</span></p>
              <p className="text-xs text-gray-400 mt-1">PNG · JPG · SVG · WebP — النسبة المثالية 3:1</p>
            </>
          )}
        </label>
      )}

      {/* Ratio warning */}
      {ratioInfo && !ratioInfo.isGood && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-amber-800">نسبة الشعار غير مناسبة</p>
              <p className="text-sm text-amber-700 mt-1">{ratioInfo.message}</p>
            </div>
          </div>

          <div className="bg-white border border-amber-100 rounded-lg p-3 text-xs text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>الأبعاد الحالية</span>
              <span className="font-mono font-medium">{ratioInfo.width} × {ratioInfo.height} px</span>
            </div>
            <div className="flex justify-between">
              <span>النسبة الحالية</span>
              <span className="font-mono font-medium text-red-500">{Math.round(ratioInfo.ratio * 100) / 100}:1</span>
            </div>
            <div className="flex justify-between">
              <span>النسبة المقترحة</span>
              <span className="font-mono font-medium text-green-600">{ratioInfo.suggestedRatio}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={forceConvert}
              disabled={processing}
              className="flex-1 text-sm bg-amber-100 hover:bg-amber-200 text-amber-800 font-medium px-3 py-2 rounded-lg transition-colors"
            >
              استخدام على أي حال
            </button>
            <button
              type="button"
              onClick={() => { setRatioInfo(null); setPendingFile(null); if (inputRef.current) inputRef.current.value = '' }}
              className="flex-1 text-sm bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium px-3 py-2 rounded-lg transition-colors"
            >
              اختيار صورة أخرى
            </button>
          </div>
        </div>
      )}

      {ratioInfo && ratioInfo.isGood && (
        <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          نسبة الشعار ممتازة ({ratioInfo.width}×{ratioInfo.height} — {Math.round(ratioInfo.ratio * 10) / 10}:1)
        </div>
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
        يتم رفع الصورة إلى Cloudinary لضمان سرعة التحميل لكل المستخدمين
      </p>
    </div>
  )
}
