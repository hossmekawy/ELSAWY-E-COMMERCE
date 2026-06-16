'use client'
import { useState } from 'react'
import Image from 'next/image'

interface PreviewData {
  image: string | null
  mobile_image: string | null
  title_ar: string
  subtitle_ar: string
  cta_text_ar: string
}

export default function BannerPreview({ data }: { data: PreviewData }) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const img = device === 'mobile' ? (data.mobile_image || data.image) : data.image
  const isDesktop = device === 'desktop'

  if (!img && !data.title_ar) return null

  return (
    <div className="space-y-3 bg-gray-50 border border-gray-200 rounded-xl p-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-gray-600 uppercase tracking-widest flex items-center gap-2">
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          معاينة مباشرة
        </p>
        {/* Device switcher */}
        <div className="flex gap-1 bg-white border border-gray-200 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${isDesktop ? 'bg-[#0A2240] text-white shadow' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            كمبيوتر
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${!isDesktop ? 'bg-[#0A2240] text-white shadow' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            موبايل
          </button>
        </div>
      </div>

      {/* Preview frame */}
      {isDesktop ? (
        /* Desktop: full-width, realistic hero aspect ratio */
        <div className="w-full overflow-hidden rounded-xl border-2 border-gray-300 bg-gray-900 shadow-inner">
          {/* Browser chrome */}
          <div className="bg-gray-200 px-3 py-1.5 flex items-center gap-2 border-b border-gray-300">
            <div className="flex gap-1">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
            </div>
            <div className="flex-1 bg-white rounded text-[9px] text-gray-400 px-2 py-0.5 truncate text-center">
              mohamedelsawy.com
            </div>
          </div>
          <div className="relative overflow-hidden" style={{ aspectRatio: '16/5' }}>
            {img ? (
              <Image src={img} alt="preview" fill className="object-cover" unoptimized />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
            {(data.title_ar || data.subtitle_ar) && (
              <div className="absolute inset-0 flex items-center px-8">
                <div className="max-w-[55%]">
                  {data.title_ar && (
                    <p className="font-black text-white text-lg leading-tight drop-shadow-lg">
                      {data.title_ar}
                    </p>
                  )}
                  {data.subtitle_ar && (
                    <p className="text-white/75 mt-1.5 text-xs">{data.subtitle_ar}</p>
                  )}
                  {data.cta_text_ar && (
                    <div className="mt-3 bg-[#2E9BF5] text-white font-bold rounded text-xs px-3 py-1.5 inline-block">
                      {data.cta_text_ar}
                    </div>
                  )}
                </div>
              </div>
            )}
            {!img && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <svg className="w-10 h-10 text-gray-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-gray-500 text-xs">ارفع صورة الكمبيوتر</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Mobile: phone frame, centered */
        <div className="flex justify-center">
          <div className="relative" style={{ width: 160 }}>
            {/* Phone chrome */}
            <div className="bg-gray-800 rounded-3xl p-2 shadow-2xl border border-gray-700">
              {/* Notch */}
              <div className="bg-gray-900 rounded-2xl overflow-hidden">
                <div className="flex justify-center pt-2 pb-1">
                  <div className="w-16 h-1.5 bg-gray-700 rounded-full" />
                </div>
                <div className="relative overflow-hidden rounded-b-xl" style={{ aspectRatio: '9/16' }}>
                  {img ? (
                    <Image src={img} alt="preview mobile" fill className="object-cover" unoptimized />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60" />
                  {(data.title_ar || data.subtitle_ar) && (
                    <div className="absolute bottom-4 start-3 end-3">
                      {data.title_ar && (
                        <p className="font-black text-white text-[9px] leading-tight drop-shadow">{data.title_ar}</p>
                      )}
                      {data.subtitle_ar && (
                        <p className="text-white/70 mt-1 text-[7px] leading-snug">{data.subtitle_ar}</p>
                      )}
                      {data.cta_text_ar && (
                        <div className="mt-1.5 bg-[#2E9BF5] text-white font-bold rounded text-[7px] px-2 py-1 inline-block">
                          {data.cta_text_ar}
                        </div>
                      )}
                    </div>
                  )}
                  {!img && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="text-gray-500 text-[9px] text-center px-2">
                        {data.mobile_image ? '' : 'لا توجد صورة موبايل'}
                      </p>
                    </div>
                  )}
                </div>
                {/* Home bar */}
                <div className="flex justify-center py-1.5">
                  <div className="w-10 h-1 bg-gray-700 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Warning: no mobile image */}
      {device === 'mobile' && !data.mobile_image && data.image && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.962-.833-2.732 0L3.072 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          لم تُرفع صورة موبايل مخصصة — سيُستخدم صورة الكمبيوتر على الموبايل أيضاً
        </p>
      )}
    </div>
  )
}
