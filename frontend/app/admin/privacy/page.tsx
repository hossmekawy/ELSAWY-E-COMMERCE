'use client'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'

interface PageImage {
  url: string
  caption_ar: string
  caption_en: string
  order: number
}

interface StaticPageData {
  slug: string
  title_ar: string
  title_en: string
  content_ar: string
  content_en: string
  hero_image: string
  images: PageImage[]
}

const TABS = [
  { id: 'content', label: 'المحتوى' },
  { id: 'images',  label: 'الصور' },
]

function fileToBase64(file: File, maxWidth = 1400, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let w = img.naturalWidth
      let h = img.naturalHeight
      if (w > maxWidth) { h = Math.round(h * maxWidth / w); w = maxWidth }
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        blob => {
          if (!blob) { reject(new Error('toBlob failed')); return }
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(blob)
        },
        'image/jpeg', quality
      )
    }
    img.onerror = reject
    img.src = url
  })
}

function ImageUploadBox({
  value, onChange, label, hint, aspect
}: {
  value: string; onChange: (v: string) => void; label: string; hint?: string; aspect?: string
}) {
  const [uploading, setUploading] = useState(false)

  const upload = async (file: File) => {
    setUploading(true)
    try { onChange(await fileToBase64(file)) }
    catch { toast.error('فشل رفع الصورة') }
    finally { setUploading(false) }
  }

  if (value) return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-on-surface-variant">{label}</p>
      <div className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-low"
        style={{ aspectRatio: aspect || '16/5' }}>
        <Image src={value} alt={label} fill className="object-cover" unoptimized />
        <button type="button"
          onClick={() => onChange('')}
          className="absolute top-2 end-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold hover:bg-red-600">
          ✕
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-on-surface-variant">{label}</p>
      <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-outline-variant rounded-xl hover:border-primary cursor-pointer transition-colors bg-surface-low"
        style={{ aspectRatio: aspect || '16/5' }}>
        <input type="file" accept="image/*" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) upload(f) }} />
        {uploading ? (
          <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        ) : (
          <div className="text-center p-4">
            <svg className="w-8 h-8 text-on-surface-variant/40 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-xs text-on-surface-variant">{label}</p>
            {hint && <p className="text-[10px] text-on-surface-variant/50 mt-0.5">{hint}</p>}
          </div>
        )}
      </label>
    </div>
  )
}

export default function AdminPrivacyPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [tab, setTab] = useState('content')
  const [form, setForm] = useState<StaticPageData | null>(null)
  const [newImg, setNewImg] = useState<PageImage>({ url: '', caption_ar: '', caption_en: '', order: 0 })

  const { isLoading } = useQuery({
    queryKey: ['admin-page-privacy'],
    queryFn: () => api.get('/admin/pages/privacy/', { headers }).then(r => {
      setForm(r.data); return r.data
    }),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => api.patch('/admin/pages/privacy/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-page-privacy'] })
      qc.invalidateQueries({ queryKey: ['page', 'privacy'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const addImage = () => {
    if (!newImg.url) { toast.error('ارفع صورة أولاً'); return }
    setForm(f => f ? { ...f, images: [...(f.images || []), { ...newImg }] } : f)
    setNewImg({ url: '', caption_ar: '', caption_en: '', order: (form?.images?.length || 0) })
  }

  const removeImage = (i: number) => {
    setForm(f => f ? { ...f, images: f.images.filter((_, idx) => idx !== i) } : f)
  }

  if (isLoading || !form) return (
    <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">{t('سياسة الخصوصية', 'Privacy Policy')}</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">تعديل محتوى صفحة سياسة الخصوصية</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/privacy" target="_blank"
            className="text-xs text-on-surface-variant border border-outline-variant px-3 py-2 rounded hover:bg-surface-low transition-colors flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            {t('معاينة', 'Preview')}
          </Link>
          <Button variant="primary" onClick={() => save.mutate()} loading={save.isPending}>
            {t('حفظ التغييرات', 'Save Changes')}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-outline-variant gap-1">
        {TABS.map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === tb.id
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}>
            {tb.label}
          </button>
        ))}
      </div>

      {/* Content tab */}
      {tab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Arabic */}
          <div className="bg-white border border-outline-variant rounded-xl p-5 space-y-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">عربي</p>
            <div>
              <label className="text-xs font-medium text-on-surface-variant block mb-1.5">العنوان بالعربية</label>
              <input
                dir="rtl"
                className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm w-full focus:ring-2 focus:ring-primary focus:outline-none text-on-surface"
                value={form.title_ar}
                onChange={e => setForm({ ...form, title_ar: e.target.value })}
                placeholder="سياسة الخصوصية"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-on-surface-variant block mb-1.5">المحتوى بالعربية (HTML)</label>
              <textarea
                dir="rtl"
                rows={20}
                className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm w-full focus:ring-2 focus:ring-primary focus:outline-none text-on-surface font-mono resize-y"
                value={form.content_ar}
                onChange={e => setForm({ ...form, content_ar: e.target.value })}
                placeholder="<h2>عنوان</h2><p>محتوى...</p>"
              />
            </div>
          </div>

          {/* English */}
          <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-5 space-y-4">
            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">English</p>
            <div>
              <label className="text-xs font-medium text-on-surface-variant block mb-1.5">Title (English)</label>
              <input
                dir="ltr"
                className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm w-full focus:ring-2 focus:ring-primary focus:outline-none text-on-surface"
                value={form.title_en}
                onChange={e => setForm({ ...form, title_en: e.target.value })}
                placeholder="Privacy Policy"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-on-surface-variant block mb-1.5">Content (English) — HTML</label>
              <textarea
                dir="ltr"
                rows={20}
                className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm w-full focus:ring-2 focus:ring-primary focus:outline-none text-on-surface font-mono resize-y"
                value={form.content_en}
                onChange={e => setForm({ ...form, content_en: e.target.value })}
                placeholder="<h2>Title</h2><p>Content...</p>"
              />
            </div>
          </div>
        </div>
      )}

      {/* Images tab */}
      {tab === 'images' && (
        <div className="space-y-6">
          {/* Hero image */}
          <div className="bg-white border border-outline-variant rounded-xl p-5">
            <h3 className="text-sm font-semibold text-on-surface mb-4">صورة الغلاف (Hero)</h3>
            <ImageUploadBox
              value={form.hero_image}
              onChange={v => setForm({ ...form, hero_image: v })}
              label="رفع صورة الغلاف"
              hint="تظهر أعلى الصفحة — النسبة المثالية 16:5"
              aspect="16/5"
            />
          </div>

          {/* Gallery images */}
          <div className="bg-white border border-outline-variant rounded-xl p-5 space-y-5">
            <h3 className="text-sm font-semibold text-on-surface">معرض الصور</h3>

            {/* Existing images */}
            {(form.images || []).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {form.images.sort((a, b) => a.order - b.order).map((img, i) => (
                  <div key={i} className="border border-outline-variant rounded-lg overflow-hidden bg-surface-low">
                    <div className="relative aspect-video">
                      <Image src={img.url} alt={img.caption_ar || ''} fill className="object-cover" unoptimized />
                      <button
                        onClick={() => removeImage(i)}
                        className="absolute top-2 end-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600">
                        ✕
                      </button>
                    </div>
                    <div className="p-3 space-y-2">
                      <input dir="rtl" value={img.caption_ar}
                        onChange={e => {
                          const imgs = [...form.images]
                          imgs[i] = { ...imgs[i], caption_ar: e.target.value }
                          setForm({ ...form, images: imgs })
                        }}
                        className="border border-outline-variant rounded px-2 py-1.5 text-xs w-full focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="تعليق بالعربية" />
                      <input dir="ltr" value={img.caption_en}
                        onChange={e => {
                          const imgs = [...form.images]
                          imgs[i] = { ...imgs[i], caption_en: e.target.value }
                          setForm({ ...form, images: imgs })
                        }}
                        className="border border-outline-variant rounded px-2 py-1.5 text-xs w-full focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="Caption (English)" />
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] text-on-surface-variant">الترتيب:</label>
                        <input type="number" value={img.order}
                          onChange={e => {
                            const imgs = [...form.images]
                            imgs[i] = { ...imgs[i], order: parseInt(e.target.value) || 0 }
                            setForm({ ...form, images: imgs })
                          }}
                          className="border border-outline-variant rounded px-2 py-1 text-xs w-16 focus:outline-none focus:ring-1 focus:ring-primary" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add new image */}
            <div className="border-2 border-dashed border-outline-variant rounded-xl p-5 space-y-4 bg-surface-low">
              <p className="text-sm font-medium text-on-surface">+ إضافة صورة جديدة</p>
              <ImageUploadBox
                value={newImg.url}
                onChange={v => setNewImg({ ...newImg, url: v })}
                label="رفع صورة"
                hint="أي نسبة — سيتم عرضها بنسبة 16:9"
                aspect="16/9"
              />
              {newImg.url && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input dir="rtl" value={newImg.caption_ar}
                    onChange={e => setNewImg({ ...newImg, caption_ar: e.target.value })}
                    className="border border-outline-variant rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="تعليق بالعربية (اختياري)" />
                  <input dir="ltr" value={newImg.caption_en}
                    onChange={e => setNewImg({ ...newImg, caption_en: e.target.value })}
                    className="border border-outline-variant rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Caption (optional)" />
                </div>
              )}
              <button onClick={addImage}
                disabled={!newImg.url}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                إضافة الصورة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save footer */}
      <div className="sticky bottom-4 flex justify-end pt-4">
        <Button variant="primary" onClick={() => save.mutate()} loading={save.isPending}>
          {t('حفظ جميع التغييرات', 'Save All Changes')}
        </Button>
      </div>
    </div>
  )
}
