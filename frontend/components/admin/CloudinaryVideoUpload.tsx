'use client'
import { useState, useCallback, useRef } from 'react'

interface Props {
  value?: string | null
  onChange: (url: string | null) => void
  onUploadingChange?: (uploading: boolean) => void
  folder?: string
}

export default function CloudinaryVideoUpload({
  value, onChange, onUploadingChange, folder = 'elsawy/videos'
}: Props) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const xhrRef = useRef<XMLHttpRequest | null>(null)

  const setUploadState = (v: boolean) => {
    setUploading(v)
    onUploadingChange?.(v)
  }

  const upload = useCallback((file: File) => {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_VIDEO_UPLOAD_PRESET
      || process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
    if (!cloudName || !preset || cloudName === 'placeholder') {
      setError('Cloudinary غير مُعدَّل')
      return
    }
    setUploadState(true)
    setProgress(0)
    setError(null)

    const fd = new FormData()
    fd.append('file', file)
    fd.append('upload_preset', preset)
    fd.append('folder', folder)
    fd.append('resource_type', 'video')

    const xhr = new XMLHttpRequest()
    xhrRef.current = xhr
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      setUploadState(false)
      try {
        const data = JSON.parse(xhr.responseText)
        if (data.error) {
          setError(`فشل الرفع: ${data.error.message}`)
        } else {
          onChange(data.secure_url)
          setProgress(0)
        }
      } catch {
        setError('استجابة غير متوقعة من Cloudinary')
      }
    }
    xhr.onerror = () => {
      setUploadState(false)
      setError('فشل الاتصال بـ Cloudinary')
    }
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`)
    xhr.send(fd)
  }, [onChange, folder])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('video/')) upload(file)
  }, [upload])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) upload(file)
  }

  const handleUrlSubmit = () => {
    if (urlInput.trim()) {
      onChange(urlInput.trim())
      setUrlInput('')
      setShowUrlInput(false)
    }
  }

  return (
    <div className="space-y-3">
      {value ? (
        <div className="space-y-2">
          <video src={value} controls preload="metadata"
            className="w-full max-h-52 rounded-lg border border-outline-variant bg-black" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-on-surface-variant truncate flex-1">{value}</p>
            <button type="button" onClick={() => onChange(null)}
              className="text-xs text-red-500 hover:text-red-700 flex-shrink-0 px-2 py-1 border border-red-200 rounded hover:bg-red-50 transition-colors">
              {/* remove */}
              حذف
            </button>
          </div>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
            dragging ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary hover:bg-gray-50'
          }`}
        >
          <input type="file" accept="video/*" className="hidden" onChange={handleChange} />
          {uploading ? (
            <div className="flex flex-col items-center gap-3 w-full px-8">
              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-gray-500">جاري الرفع... {progress}%</span>
            </div>
          ) : (
            <>
              <svg className="w-9 h-9 text-gray-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.259a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
              </svg>
              <p className="text-xs text-gray-400">اسحب فيديو أو <span className="text-primary underline">انقر للرفع</span></p>
              <p className="text-[11px] text-gray-300 mt-1">MP4, WebM, MOV</p>
            </>
          )}
        </label>
      )}

      {!value && (
        <div>
          {showUrlInput ? (
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleUrlSubmit()}
                placeholder="https://youtube.com/watch?v=... أو رابط MP4"
                dir="ltr"
                className="flex-1 border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none text-on-surface"
              />
              <button type="button" onClick={handleUrlSubmit}
                className="px-3 py-2 bg-primary text-white text-xs rounded hover:bg-primary/90 transition-colors">
                تطبيق
              </button>
              <button type="button" onClick={() => setShowUrlInput(false)}
                className="px-3 py-2 border border-outline-variant text-on-surface-variant text-xs rounded hover:bg-surface transition-colors">
                إلغاء
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setShowUrlInput(true)}
              className="text-xs text-on-surface-variant hover:text-primary transition-colors underline">
              أو الصق رابط YouTube / Vimeo / MP4
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
          {error.includes('resource_type') && (
            <span className="ms-1 text-gray-500">— تأكد من تفعيل نوع الملف &quot;video&quot; في إعدادات Cloudinary preset</span>
          )}
        </p>
      )}
    </div>
  )
}
