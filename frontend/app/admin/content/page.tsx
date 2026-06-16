'use client'
import { useState } from 'react'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import BannerImageUpload from '@/components/admin/BannerImageUpload'
import SmartLinkInput from '@/components/admin/SmartLinkInput'
import BannerPreview from '@/components/admin/BannerPreview'
import toast from 'react-hot-toast'

interface Banner {
  id: number
  title_ar: string; title_en: string
  subtitle_ar: string; subtitle_en: string
  cta_text_ar: string; cta_text_en: string
  image: string; mobile_image: string
  link_url?: string; position: string
  is_active: boolean; order: number
}

const EMPTY_FORM = {
  title_ar: '', title_en: '', subtitle_ar: '', subtitle_en: '',
  cta_text_ar: 'تصفح المنتجات', cta_text_en: 'Browse Products',
  image: null as string | null, mobile_image: null as string | null,
  link_url: '', position: 'hero', is_active: true, order: 0,
}

export default function AdminContentPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Banner | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => api.get('/admin/banners/', { headers }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, mobile_image: form.mobile_image || '' }
      return editing
        ? api.patch(`/admin/banners/${editing.id}/`, payload, { headers })
        : api.post('/admin/banners/', payload, { headers })
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-banners'] })
      setOpen(false); setEditing(null)
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/banners/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-banners'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openNew = () => { setEditing(null); setForm({ ...EMPTY_FORM }); setOpen(true) }
  const openEdit = (b: Banner) => {
    setEditing(b)
    setForm({
      title_ar: b.title_ar || '', title_en: b.title_en || '',
      subtitle_ar: b.subtitle_ar || '', subtitle_en: b.subtitle_en || '',
      cta_text_ar: b.cta_text_ar || 'تصفح المنتجات', cta_text_en: b.cta_text_en || 'Browse Products',
      image: b.image || null, mobile_image: b.mobile_image || null,
      link_url: b.link_url || '', position: b.position, is_active: b.is_active, order: b.order,
    })
    setOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('إدارة المحتوى', 'Content Management')}</h1>
        <button onClick={openNew}
          className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90">
          + {t('بانر جديد', 'New Banner')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (data || []).map((b: Banner) => (
          <div key={b.id} className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card hover:shadow-md transition-shadow">
            <div className="relative bg-on-surface/10" style={{ aspectRatio: '16/5' }}>
              {b.image && <Image src={b.image} alt={b.title_ar || ''} fill className="object-cover" unoptimized />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute top-2 start-2 flex gap-1.5">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${b.is_active ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}>
                  {b.is_active ? 'مفعّل' : 'معطّل'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-black/50 text-white capitalize">{b.position}</span>
              </div>
              {b.mobile_image && (
                <div className="absolute top-2 end-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  موبايل
                </div>
              )}
              <div className="absolute bottom-2 start-2 end-2">
                {b.title_ar && <p className="text-white text-sm font-bold truncate drop-shadow">{b.title_ar}</p>}
                {b.subtitle_ar && <p className="text-white/70 text-xs truncate">{b.subtitle_ar}</p>}
              </div>
            </div>
            <div className="p-3 flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">ترتيب: <span className="font-bold text-on-surface">{b.order}</span></span>
              <div className="flex gap-2">
                <button onClick={() => openEdit(b)} className="bg-primary text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-primary/90 transition-colors">{t('تعديل', 'Edit')}</button>
                <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm delete?'))) del.mutate(b.id) }} className="border border-red-200 text-red-500 px-3 py-1.5 rounded text-xs hover:bg-red-50 transition-colors">{t('حذف', 'Delete')}</button>
              </div>
            </div>
          </div>
        ))}
        {!isLoading && !(data || []).length && (
          <div className="col-span-3 text-center py-20 bg-white border-2 border-dashed border-outline-variant rounded-lg">
            <svg className="w-14 h-14 mx-auto mb-3 text-outline-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            <p className="text-on-surface-variant font-medium">{t('لا توجد بانرات بعد', 'No banners yet')}</p>
            <button onClick={openNew} className="mt-4 text-sm text-primary hover:underline font-medium">
              + {t('أضف أول بانر', 'Add your first banner')}
            </button>
          </div>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} size="2xl"
        title={editing ? t('تعديل البانر', 'Edit Banner') : t('بانر جديد', 'New Banner')}>
        <div className="space-y-6">

          {/* ── Live preview (always on top, full width) ── */}
          <BannerPreview data={{
            image: form.image,
            mobile_image: form.mobile_image,
            title_ar: form.title_ar,
            subtitle_ar: form.subtitle_ar,
            cta_text_ar: form.cta_text_ar,
          }} />

          {/* ── Two-column: images left | text right ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* LEFT — images */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest border-b border-outline-variant pb-2">الصور</h3>

              {/* Desktop image */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  <p className="text-sm font-semibold text-on-surface">صورة الكمبيوتر <span className="text-red-500">*</span></p>
                  <span className="text-[10px] text-on-surface-variant bg-surface-low border border-outline-variant px-2 py-0.5 rounded-full">نسبة 16:5</span>
                </div>
                <BannerImageUpload value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
              </div>

              {/* Mobile image */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  <p className="text-sm font-semibold text-on-surface">صورة الموبايل</p>
                  <span className="text-[10px] text-on-surface-variant bg-surface-low border border-outline-variant px-2 py-0.5 rounded-full">9:16 أو 1:1</span>
                  <span className="text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">اختياري</span>
                </div>
                <MobileBannerUpload value={form.mobile_image} onChange={(url) => setForm({ ...form, mobile_image: url })} />
              </div>
            </div>

            {/* RIGHT — text & settings */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest border-b border-outline-variant pb-2">النصوص والإعدادات</h3>

              {/* Arabic texts */}
              <div className="space-y-3 bg-surface-low border border-outline-variant rounded-lg p-3">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">عربي</p>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">العنوان الرئيسي</label>
                  <input className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface text-right"
                    value={form.title_ar} onChange={e => setForm({ ...form, title_ar: e.target.value })}
                    placeholder="محمد الصاوي" dir="rtl" />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">الوصف</label>
                  <input className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface text-right"
                    value={form.subtitle_ar} onChange={e => setForm({ ...form, subtitle_ar: e.target.value })}
                    placeholder="جودة تصنع الفرق" dir="rtl" />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">نص الزر</label>
                  <input className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface text-right"
                    value={form.cta_text_ar} onChange={e => setForm({ ...form, cta_text_ar: e.target.value })}
                    placeholder="تصفح المنتجات" dir="rtl" />
                </div>
              </div>

              {/* English texts */}
              <div className="space-y-3 bg-blue-50/40 border border-blue-100 rounded-lg p-3">
                <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">English</p>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">Title</label>
                  <input className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface"
                    value={form.title_en} onChange={e => setForm({ ...form, title_en: e.target.value })}
                    placeholder="Elsawy Group" dir="ltr" />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">Subtitle</label>
                  <input className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface"
                    value={form.subtitle_en} onChange={e => setForm({ ...form, subtitle_en: e.target.value })}
                    placeholder="Quality that makes the difference" dir="ltr" />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">CTA Text</label>
                  <input className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface"
                    value={form.cta_text_en} onChange={e => setForm({ ...form, cta_text_en: e.target.value })}
                    placeholder="Browse Products" dir="ltr" />
                </div>
              </div>

              {/* Link */}
              <SmartLinkInput value={form.link_url} onChange={v => setForm({ ...form, link_url: v })} />

              {/* Position + Order */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">الموقع / Position</label>
                  <select className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface"
                    value={form.position} onChange={e => setForm({ ...form, position: e.target.value })}>
                    <option value="hero">🖼️ Hero — رئيسي</option>
                    <option value="popup">💬 Popup — منبثق</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">الترتيب</label>
                  <input type="number" className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface"
                    value={form.order} onChange={e => setForm({ ...form, order: parseInt(e.target.value) || 0 })} />
                </div>
              </div>

              {/* Active toggle */}
              <button type="button" onClick={() => setForm({ ...form, is_active: !form.is_active })}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-colors ${form.is_active ? 'border-green-400 bg-green-50' : 'border-outline-variant bg-surface-low'}`}>
                <span className={`text-sm font-semibold ${form.is_active ? 'text-green-700' : 'text-on-surface-variant'}`}>
                  {form.is_active ? '✓ مفعّل — يظهر على الموقع' : '○ معطّل — مخفي من الموقع'}
                </span>
                <div className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${form.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all"
                    style={{ insetInlineStart: form.is_active ? '22px' : '2px' }} />
                </div>
              </button>
            </div>
          </div>

          {/* Save button */}
          <Button variant="primary" fullWidth onClick={() => save.mutate()} loading={save.isPending}>
            {editing ? 'حفظ التعديلات' : 'إضافة البانر'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function fileToBase64(file: File, maxWidth = 1080, quality = 0.88): Promise<string> {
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
        (blob) => {
          if (!blob) { reject(new Error('toBlob failed')); return }
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(blob)
        },
        'image/jpeg',
        quality
      )
    }
    img.onerror = reject
    img.src = url
  })
}

// Simplified mobile upload (portrait ratio)
function MobileBannerUpload({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = async (file: File) => {
    setUploading(true); setError(null)
    try {
      const base64 = await fileToBase64(file)
      onChange(base64)
    } catch { setError('فشل معالجة الصورة') }
    finally { setUploading(false) }
  }

  if (value) {
    return (
      <div className="flex items-start gap-4">
        <div className="relative rounded-lg overflow-hidden border border-outline-variant bg-surface-low flex-shrink-0"
          style={{ width: 80, aspectRatio: '9/16' }}>
          <Image src={value} alt="mobile" fill className="object-cover" />
        </div>
        <div className="space-y-2 pt-2">
          <p className="text-xs text-green-600 font-medium">✓ صورة الموبايل محددة</p>
          <button type="button" onClick={() => onChange(null)} className="text-xs text-red-500 underline">حذف</button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-outline-variant rounded-lg hover:border-primary cursor-pointer transition-colors"
        style={{ aspectRatio: '16/5' }}>
        <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) upload(f) }} />
        {uploading ? (
          <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        ) : (
          <div className="text-center p-4">
            <svg className="w-8 h-8 text-on-surface-variant/40 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
            <p className="text-xs text-on-surface-variant">رفع صورة الموبايل <span className="text-primary">(اختياري)</span></p>
            <p className="text-[10px] text-on-surface-variant/60 mt-0.5">النسبة المثالية: 9:16 أو 1:1</p>
          </div>
        )}
      </label>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}
