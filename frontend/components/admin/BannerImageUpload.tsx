'use client'
import { useState, useCallback, useRef } from 'react'
import Image from 'next/image'
import { uploadToCloudinary, cld } from '@/lib/utils/cloudinary'

// Hero banners: ideal 16:9. Accepted: 14:9 (1.55) to 21:9 (2.33)
const IDEAL_W = 16
const IDEAL_H = 9
const MIN_RATIO = 1.4
const MAX_RATIO = 2.5

interface RatioInfo {
  width: number
  height: number
  ratio: number
  isGood: boolean
  suggestion: string
}

function analyzeRatio(w: number, h: number): RatioInfo {
  const ratio = w / h
  const isGood = ratio >= MIN_RATIO && ratio <= MAX_RATIO
  let suggestion = ''
  if (!isGood) {
    if (ratio < 1) suggestion = `الصورة عمودية (${w}×${h}). الصور العريضة مناسبة للبانر — النسبة المثالية 16:9`
    else if (ratio < MIN_RATIO) suggestion = `النسبة الحالية ${ratio.toFixed(2)}:1 قريبة من المربع. يُنصح بـ 16:9 أو 2:1`
    else suggestion = `الصورة عريضة جداً (${ratio.toFixed(2)}:1). يُنصح بـ 16:9 أو 21:9`
  }
  return { width: w, height: h, ratio, isGood, suggestion }
}

function getDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => { URL.revokeObjectURL(url); resolve({ width: img.naturalWidth, height: img.naturalHeight }) }
    img.onerror = () => { URL.revokeObjectURL(url); reject() }
    img.src = url
  })
}

// Center-crop to target ratio, resize to maxWidth, upload to Cloudinary, return secure URL
function cropAndUpload(file: File, targetW: number, targetH: number, maxWidth = 1280, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const srcW = img.naturalWidth
      const srcH = img.naturalHeight
      const targetRatio = targetW / targetH
      const srcRatio = srcW / srcH

      let cropW = srcW
      let cropH = srcH
      if (srcRatio > targetRatio) {
        cropW = Math.round(srcH * targetRatio)
      } else {
        cropH = Math.round(srcW / targetRatio)
      }
      const cropX = Math.round((srcW - cropW) / 2)
      const cropY = Math.round((srcH - cropH) / 2)

      const outW = Math.min(cropW, maxWidth)
      const outH = Math.round(outW / targetRatio)

      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH)
      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error('toBlob failed')); return }
          uploadToCloudinary(blob, 'elsawy/banners').then(resolve).catch(reject)
        },
        'image/jpeg',
        quality
      )
    }
    img.onerror = reject
    img.src = url
  })
}

// Resize only (no crop), upload to Cloudinary, return secure URL
function resizeAndUpload(file: File, maxWidth = 1280, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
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
      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error('toBlob failed')); return }
          uploadToCloudinary(blob, 'elsawy/banners').then(resolve).catch(reject)
        },
        'image/jpeg',
        quality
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

export default function BannerImageUpload({ value, onChange }: Props) {
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState<'checking' | 'resizing' | 'done' | null>(null)
  const [ratioInfo, setRatioInfo] = useState<RatioInfo | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const processFile = useCallback(async (file: File) => {
    setError(null)
    setRatioInfo(null)
    setPendingFile(null)

    setProgress('checking')
    let dims: { width: number; height: number }
    try {
      dims = await getDimensions(file)
    } catch {
      setError('تعذّر قراءة أبعاد الصورة')
      setProgress(null)
      return
    }
    setProgress(null)

    const info = analyzeRatio(dims.width, dims.height)
    setRatioInfo(info)

    if (info.isGood) {
      setProcessing(true)
      setProgress('resizing')
      try {
        const url = await resizeAndUpload(file)
        onChange(url)
        setRatioInfo(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'فشل معالجة الصورة')
      } finally {
        setProcessing(false)
        setProgress(null)
      }
    } else {
      setPendingFile(file)
    }
  }, [onChange])

  const doCropAndConvert = async () => {
    if (!pendingFile) return
    setProcessing(true)
    setProgress('resizing')
    try {
      const url = await cropAndUpload(pendingFile, IDEAL_W, IDEAL_H)
      onChange(url)
      setRatioInfo(null)
      setPendingFile(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل معالجة الصورة')
    } finally {
      setProcessing(false)
      setProgress(null)
    }
  }

  const doConvertAsIs = async () => {
    if (!pendingFile) return
    setProcessing(true)
    setProgress('resizing')
    try {
      const url = await resizeAndUpload(pendingFile)
      onChange(url)
      setRatioInfo(null)
      setPendingFile(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل معالجة الصورة')
    } finally {
      setProcessing(false)
      setProgress(null)
    }
  }

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) { setError('يُسمح فقط بالصور'); return }
    processFile(file)
  }, [processFile])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const progressLabel = progress === 'checking' ? 'جاري فحص الصورة...'
    : progress === 'resizing' ? 'جاري ضغط الصورة...'
    : null

  return (
    <div className="space-y-3">
      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-900" style={{ aspectRatio: '16/5', maxHeight: '200px' }}>
          <Image src={cld(value, 'f_auto,q_auto,w_640')} alt="Banner" fill className="object-cover" unoptimized={value.startsWith('data:')} />
          <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent pointer-events-none" />
          <button
            type="button"
            onClick={() => { onChange(null); setRatioInfo(null); setPendingFile(null); setError(null) }}
            className="absolute top-2 end-2 bg-black/70 hover:bg-black/90 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-medium"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01" /></svg>
            تغيير الصورة
          </button>
          <div className="absolute bottom-2 start-2 bg-green-500/90 text-white text-[10px] px-2 py-0.5 rounded-full font-medium">✓ تم تحميل صورة الكمبيوتر</div>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center w-full rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
            dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50'
          }`}
          style={{ aspectRatio: '16/5', maxHeight: '200px' }}
        >
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          {processing ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-gray-500">{progressLabel}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <svg className="w-12 h-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-sm text-gray-500">اسحب الصورة هنا أو <span className="text-blue-500 underline">انقر للاختيار</span></p>
              <p className="text-xs text-gray-400">النسبة المثالية <strong>16:9</strong> — PNG أو JPG أو WebP</p>
            </div>
          )}
        </label>
      )}

      {ratioInfo?.isGood && (
        <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span>نسبة ممتازة ({ratioInfo.width}×{ratioInfo.height} — {ratioInfo.ratio.toFixed(2)}:1)</span>
        </div>
      )}

      {ratioInfo && !ratioInfo.isGood && pendingFile && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-sm font-semibold text-amber-800">نسبة الصورة غير مناسبة للبانر</p>
          </div>

          <div className="bg-white border border-amber-100 rounded-lg p-3 text-xs space-y-1.5 text-gray-600">
            <div className="flex justify-between">
              <span>الأبعاد الحالية</span>
              <span className="font-mono font-medium">{ratioInfo.width} × {ratioInfo.height} px</span>
            </div>
            <div className="flex justify-between">
              <span>النسبة الحالية</span>
              <span className="font-mono font-medium text-red-500">{ratioInfo.ratio.toFixed(2)}:1</span>
            </div>
            <div className="flex justify-between">
              <span>النسبة المثالية</span>
              <span className="font-mono font-medium text-green-600">16:9</span>
            </div>
            <p className="text-amber-700 pt-1 border-t border-amber-100">{ratioInfo.suggestion}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={doCropAndConvert}
              disabled={processing}
              className="flex items-center justify-center gap-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-3 py-2.5 rounded-lg transition-colors"
            >
              {processing ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              )}
              تعديل وقص تلقائي (16:9)
            </button>
            <button
              type="button"
              onClick={doConvertAsIs}
              disabled={processing}
              className="text-sm bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50 text-gray-700 font-medium px-3 py-2.5 rounded-lg transition-colors"
            >
              استخدام كما هي
            </button>
          </div>

          <button
            type="button"
            onClick={() => { setRatioInfo(null); setPendingFile(null); if (inputRef.current) inputRef.current.value = '' }}
            className="w-full text-xs text-gray-400 hover:text-gray-600 underline"
          >
            اختيار صورة أخرى
          </button>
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
    </div>
  )
}
