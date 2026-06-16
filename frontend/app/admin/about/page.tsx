'use client'
import { useState, useCallback } from 'react'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

interface AboutPage {
  slug: string
  title_ar: string
  title_en: string
  content_ar: string
  content_en: string
}

interface SiteSettings {
  stat_years: number
  stat_clients: number
  stat_products: number
  stat_branches: number
}

interface Photo {
  id: number
  image: string
  caption_ar: string
  caption_en: string
  order: number
  is_active: boolean
}

const TABS = [
  { id: 'content', label: 'النص والعنوان' },
  { id: 'stats',   label: 'الأرقام' },
  { id: 'photos',  label: 'الصور' },
]

function fileToBase64(file: File, maxWidth = 1200, quality = 0.88): Promise<string> {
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

export default function AdminAboutPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [tab, setTab] = useState('content')

  // ── Page content ─────────────────────────────────────────────────────────
  const [pageForm, setPageForm] = useState<AboutPage | null>(null)

  const { isLoading: pageLoading } = useQuery({
    queryKey: ['admin-about-page'],
    queryFn: () => api.get('/admin/pages/about/', { headers }).then(r => {
      setPageForm(r.data); return r.data
    }),
    enabled: !!accessToken,
  })

  const savePage = useMutation({
    mutationFn: () => api.patch('/admin/pages/about/', pageForm, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-about-page'] })
      qc.invalidateQueries({ queryKey: ['page', 'about'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Stats ────────────────────────────────────────────────────────────────
  const [statsForm, setStatsForm] = useState<SiteSettings | null>(null)

  const { isLoading: statsLoading } = useQuery({
    queryKey: ['site-settings-about'],
    queryFn: () => api.get('/cms/settings/', { headers }).then(r => {
      setStatsForm({
        stat_years: r.data.stat_years,
        stat_clients: r.data.stat_clients,
        stat_products: r.data.stat_products,
        stat_branches: r.data.stat_branches,
      })
      return r.data
    }),
    enabled: !!accessToken,
  })

  const saveStats = useMutation({
    mutationFn: () => api.patch('/cms/settings/', statsForm, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['site-settings'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Photos ────────────────────────────────────────────────────────────────
  const { data: photos = [], isLoading: photosLoading } = useQuery<Photo[]>({
    queryKey: ['admin-about-photos'],
    queryFn: () => api.get('/admin/about-photos/', { headers }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const [photoModal, setPhotoModal] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState<Photo | null>(null)
  const [photoForm, setPhotoForm] = useState({
    image: null as string | null, caption_ar: '', caption_en: '', order: 0, is_active: true,
  })
  const [uploading, setUploading] = useState(false)

  const openAddPhoto = () => {
    setEditingPhoto(null)
    setPhotoForm({ image: null, caption_ar: '', caption_en: '', order: photos.length, is_active: true })
    setPhotoModal(true)
  }
  const openEditPhoto = (p: Photo) => {
    setEditingPhoto(p)
    setPhotoForm({ image: p.image, caption_ar: p.caption_ar, caption_en: p.caption_en, order: p.order, is_active: p.is_active })
    setPhotoModal(true)
  }

  const handlePhotoFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) { toast.error('يُسمح فقط بالصور'); return }
    setUploading(true)
    try {
      const base64 = await fileToBase64(file)
      setPhotoForm(f => ({ ...f, image: base64 }))
    } catch { toast.error('فشل معالجة الصورة') }
    finally { setUploading(false) }
  }, [])

  const savePhoto = useMutation({
    mutationFn: () => {
      if (!photoForm.image) throw new Error('no image')
      return editingPhoto
        ? api.patch(`/admin/about-photos/${editingPhoto.id}/`, photoForm, { headers })
        : api.post('/admin/about-photos/', photoForm, { headers })
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-about-photos'] })
      setPhotoModal(false)
    },
    onError: (err: unknown) => {
      if ((err as Error).message === 'no image') toast.error('يجب اختيار صورة')
      else toast.error(t('حدث خطأ', 'Error'))
    },
  })

  const deletePhoto = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/about-photos/${id}/`, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحذف', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['admin-about-photos'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const togglePhotoActive = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      api.patch(`/admin/about-photos/${id}/`, { is_active }, { headers }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-about-photos'] }),
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-1 h-8 bg-primary rounded-full flex-shrink-0" />
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-on-surface">صفحة «من نحن»</h1>
          <p className="text-xs text-on-surface-variant mt-0.5">تعديل المحتوى والأرقام والصور</p>
        </div>
      </div>

      {/* Tabs — scrollable on mobile */}
      <div className="overflow-x-auto -mx-1 px-1 pb-0.5">
        <div className="flex gap-1 bg-surface-low border border-outline-variant rounded-lg p-1 min-w-max w-full sm:w-fit">
          {TABS.map(tb => (
            <button key={tb.id} onClick={() => setTab(tb.id)}
              className={`px-3 sm:px-4 py-2 rounded text-sm font-medium transition-colors whitespace-nowrap ${
                tab === tb.id ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}>
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab: Content ──────────────────────────────────────────────────── */}
      {tab === 'content' && (
        <div className="bg-white border border-outline-variant rounded-xl p-4 sm:p-6 space-y-5 sm:space-y-6">
          <h2 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest border-b border-outline-variant pb-3">
            العنوان والمحتوى
          </h2>

          {pageLoading ? (
            <div className="flex justify-center py-12"><LoadingSpinner /></div>
          ) : pageForm ? (
            <>
              {/* Titles — stacked on mobile, 2-col on md+ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                    العنوان بالعربية <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none text-right"
                    value={pageForm.title_ar} dir="rtl"
                    onChange={e => setPageForm({ ...pageForm, title_ar: e.target.value })}
                    placeholder="من نحن"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Title (EN)</label>
                  <input
                    className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                    value={pageForm.title_en} dir="ltr"
                    onChange={e => setPageForm({ ...pageForm, title_en: e.target.value })}
                    placeholder="About Us"
                  />
                </div>
              </div>

              {/* Content AR */}
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  المحتوى بالعربية
                  <span className="text-on-surface-variant/60 font-normal ms-2 hidden sm:inline">
                    (يدعم HTML مثل &lt;p&gt;، &lt;b&gt;، &lt;ul&gt;)
                  </span>
                </label>
                <textarea
                  rows={8}
                  className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none font-mono resize-y"
                  value={pageForm.content_ar} dir="rtl"
                  onChange={e => setPageForm({ ...pageForm, content_ar: e.target.value })}
                  placeholder="<p>محتوى الصفحة بالعربية...</p>"
                />
                {pageForm.content_ar && (
                  <details className="mt-2">
                    <summary className="text-xs text-primary cursor-pointer select-none">معاينة</summary>
                    <div
                      className="mt-2 p-3 sm:p-4 bg-surface-low border border-outline-variant rounded-lg text-sm text-on-surface-variant leading-relaxed prose prose-sm max-w-none"
                      dir="rtl"
                      dangerouslySetInnerHTML={{ __html: pageForm.content_ar }}
                    />
                  </details>
                )}
              </div>

              {/* Content EN */}
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Content (EN)
                  <span className="text-on-surface-variant/60 font-normal ms-2 hidden sm:inline">(supports HTML)</span>
                </label>
                <textarea
                  rows={8}
                  className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none font-mono resize-y"
                  value={pageForm.content_en} dir="ltr"
                  onChange={e => setPageForm({ ...pageForm, content_en: e.target.value })}
                  placeholder="<p>Page content in English...</p>"
                />
                {pageForm.content_en && (
                  <details className="mt-2">
                    <summary className="text-xs text-primary cursor-pointer select-none">Preview</summary>
                    <div
                      className="mt-2 p-3 sm:p-4 bg-surface-low border border-outline-variant rounded-lg text-sm text-on-surface-variant leading-relaxed prose prose-sm max-w-none"
                      dir="ltr"
                      dangerouslySetInnerHTML={{ __html: pageForm.content_en }}
                    />
                  </details>
                )}
              </div>

              <button
                onClick={() => savePage.mutate()}
                disabled={savePage.isPending}
                className="w-full sm:w-auto bg-primary text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {savePage.isPending ? 'جاري الحفظ...' : 'حفظ النص والعنوان'}
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* ── Tab: Stats ───────────────────────────────────────────────────── */}
      {tab === 'stats' && (
        <div className="bg-white border border-outline-variant rounded-xl p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-outline-variant pb-3">
            <h2 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">الأرقام والإحصائيات</h2>
            <p className="text-xs text-on-surface-variant mt-1">تظهر هذه الأرقام في صفحة «من نحن» وفي باقي أجزاء الموقع.</p>
          </div>

          {statsLoading ? (
            <div className="flex justify-center py-12"><LoadingSpinner /></div>
          ) : statsForm ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { key: 'stat_years',    label: 'سنوات الخبرة', icon: '🏆' },
                  { key: 'stat_clients',  label: 'عدد العملاء',  icon: '👥' },
                  { key: 'stat_products', label: 'المنتجات',     icon: '📦' },
                  { key: 'stat_branches', label: 'الفروع',       icon: '🏢' },
                ].map(({ key, label, icon }) => (
                  <div key={key} className="bg-surface-low border border-outline-variant rounded-xl p-3 sm:p-4 text-center space-y-2">
                    <span className="text-xl sm:text-2xl">{icon}</span>
                    <label className="block text-xs font-semibold text-on-surface-variant leading-tight">{label}</label>
                    <input
                      type="number" min={0}
                      className="w-full border border-outline-variant rounded-lg px-2 py-2 text-center text-base sm:text-lg font-bold text-primary bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                      value={(statsForm as unknown as Record<string, number>)[key]}
                      onChange={e => setStatsForm({ ...statsForm, [key]: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                ))}
              </div>

              <button
                onClick={() => saveStats.mutate()}
                disabled={saveStats.isPending}
                className="w-full sm:w-auto bg-primary text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {saveStats.isPending ? 'جاري الحفظ...' : 'حفظ الأرقام'}
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* ── Tab: Photos ──────────────────────────────────────────────────── */}
      {tab === 'photos' && (
        <div className="bg-white border border-outline-variant rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Header row */}
          <div className="flex items-center justify-between border-b border-outline-variant pb-3 gap-2">
            <h2 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest leading-tight">
              صور «من نحن»
            </h2>
            <button
              onClick={openAddPhoto}
              className="flex-shrink-0 bg-primary text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              إضافة صورة
            </button>
          </div>

          {photosLoading ? (
            <div className="flex justify-center py-12"><LoadingSpinner /></div>
          ) : photos.length === 0 ? (
            <div className="text-center py-12 sm:py-16 border-2 border-dashed border-outline-variant rounded-xl">
              <svg className="w-12 sm:w-14 h-12 sm:h-14 mx-auto mb-3 text-outline-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-on-surface-variant font-medium mb-1">لا توجد صور بعد</p>
              <p className="text-xs text-on-surface-variant/60 mb-4 px-4">أضف صور تعبّر عن شركتك وتظهر في صفحة «من نحن»</p>
              <button onClick={openAddPhoto} className="text-sm text-primary hover:underline font-medium">+ إضافة أول صورة</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className={`relative group rounded-xl overflow-hidden border-2 transition-all ${
                    photo.is_active ? 'border-outline-variant' : 'border-dashed border-outline-variant opacity-60'
                  }`}
                >
                  {/* Image */}
                  <div className="relative aspect-square bg-surface-low">
                    <Image src={photo.image} alt={photo.caption_ar || ''} fill className="object-cover sm:group-hover:scale-105 sm:transition-transform sm:duration-500" unoptimized />
                  </div>

                  {/* Caption */}
                  {photo.caption_ar && (
                    <div className="px-2 py-1.5 bg-white border-t border-outline-variant">
                      <p className="text-xs text-on-surface truncate text-right">{photo.caption_ar}</p>
                    </div>
                  )}

                  {/* Status badge (top-start, always visible) */}
                  <div className="absolute top-1.5 start-1.5">
                    <button
                      onClick={() => togglePhotoActive.mutate({ id: photo.id, is_active: !photo.is_active })}
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium leading-tight ${
                        photo.is_active ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'
                      }`}
                    >
                      {photo.is_active ? '✓' : '○'}
                    </button>
                  </div>

                  {/* Action buttons — always visible on mobile, hover-only on desktop */}
                  <div className="absolute top-1.5 end-1.5 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 sm:transition-opacity">
                    <button
                      onClick={() => openEditPhoto(photo)}
                      className="w-6 h-6 sm:w-7 sm:h-7 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-sm transition-colors"
                      title="تعديل"
                    >
                      <svg className="w-3 h-3 text-on-surface" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => { if (confirm('حذف هذه الصورة؟')) deletePhoto.mutate(photo.id) }}
                      className="w-6 h-6 sm:w-7 sm:h-7 bg-red-500/90 hover:bg-red-500 rounded-full flex items-center justify-center shadow-sm transition-colors"
                      title="حذف"
                    >
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>

                  {/* Order badge */}
                  <div className="absolute bottom-1.5 start-1.5 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded font-mono leading-tight">
                    #{photo.order}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Photo Modal ───────────────────────────────────────────────────── */}
      <Modal
        isOpen={photoModal}
        onClose={() => setPhotoModal(false)}
        size="lg"
        title={editingPhoto ? 'تعديل الصورة' : 'إضافة صورة جديدة'}
      >
        <div className="space-y-4 sm:space-y-5">
          {/* Image upload */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">
              الصورة <span className="text-red-500">*</span>
            </label>
            {photoForm.image ? (
              <div className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-low" style={{ aspectRatio: '4/3' }}>
                <Image src={photoForm.image} alt="preview" fill className="object-cover" unoptimized />
                <button
                  type="button"
                  onClick={() => setPhotoForm(f => ({ ...f, image: null }))}
                  className="absolute top-2 end-2 bg-red-500 text-white text-xs px-2.5 py-1.5 rounded-lg font-medium hover:bg-red-600 transition-colors"
                >
                  تغيير
                </button>
              </div>
            ) : (
              <label
                className="flex flex-col items-center justify-center w-full border-2 border-dashed border-outline-variant rounded-xl cursor-pointer hover:border-primary transition-colors bg-surface-low"
                style={{ aspectRatio: '4/3', maxHeight: 260 }}
              >
                <input
                  type="file" accept="image/*" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoFile(f) }}
                />
                {uploading ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-9 h-9 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-on-surface-variant">جاري معالجة الصورة...</span>
                  </div>
                ) : (
                  <div className="text-center p-4 sm:p-6 space-y-2">
                    <svg className="w-10 sm:w-12 h-10 sm:h-12 text-outline-variant mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-sm text-on-surface-variant">
                      <span className="hidden sm:inline">اسحب الصورة هنا أو </span>
                      <span className="text-primary underline">انقر للاختيار</span>
                    </p>
                    <p className="text-xs text-on-surface-variant/60">PNG أو JPG أو WebP</p>
                  </div>
                )}
              </label>
            )}
          </div>

          {/* Captions — stacked on mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">تعليق الصورة (عربي)</label>
              <input
                className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none text-right"
                value={photoForm.caption_ar} dir="rtl"
                onChange={e => setPhotoForm(f => ({ ...f, caption_ar: e.target.value }))}
                placeholder="وصف الصورة بالعربية"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Caption (EN)</label>
              <input
                className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                value={photoForm.caption_en} dir="ltr"
                onChange={e => setPhotoForm(f => ({ ...f, caption_en: e.target.value }))}
                placeholder="Photo caption in English"
              />
            </div>
          </div>

          {/* Order + Active — always side-by-side, they're short */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">الترتيب</label>
              <input
                type="number" min={0}
                className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface bg-white focus:ring-2 focus:ring-primary focus:outline-none text-center"
                value={photoForm.order}
                onChange={e => setPhotoForm(f => ({ ...f, order: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">الحالة</label>
              <button
                type="button"
                onClick={() => setPhotoForm(f => ({ ...f, is_active: !f.is_active }))}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border-2 transition-colors text-sm font-medium ${
                  photoForm.is_active
                    ? 'border-green-400 bg-green-50 text-green-700'
                    : 'border-outline-variant bg-surface-low text-on-surface-variant'
                }`}
              >
                <span className="text-xs sm:text-sm">{photoForm.is_active ? '✓ ظاهر' : '○ مخفي'}</span>
                <div className={`relative w-8 h-4 rounded-full flex-shrink-0 ${photoForm.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <div className="absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-all"
                    style={{ insetInlineStart: photoForm.is_active ? '17px' : '2px' }} />
                </div>
              </button>
            </div>
          </div>

          <button
            onClick={() => savePhoto.mutate()}
            disabled={savePhoto.isPending || uploading}
            className="w-full bg-primary text-white py-3 rounded-lg text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {savePhoto.isPending ? 'جاري الحفظ...' : editingPhoto ? 'حفظ التعديلات' : 'إضافة الصورة'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
