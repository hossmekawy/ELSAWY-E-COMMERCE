'use client'
import { useState, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'

/* ─── Types ─────────────────────────────────────────────── */
type RowStatus = 'idle' | 'saving' | 'saved' | 'error'

interface BulkRow {
  _id: string
  _status: RowStatus
  _error: string
  _imgUploading: boolean
  name_ar: string
  name_en: string
  sku: string
  category: string
  brand: string
  price: string
  sale_price: string
  stock: string
  main_image: string
  is_active: boolean
  is_featured: boolean
  is_new_arrival: boolean
  description_ar: string
  description_en: string
}

const makeRow = (overrides: Partial<BulkRow> = {}): BulkRow => ({
  _id: crypto.randomUUID(),
  _status: 'idle',
  _error: '',
  _imgUploading: false,
  name_ar: '',
  name_en: '',
  sku: '',
  category: '',
  brand: '',
  price: '',
  sale_price: '',
  stock: '0',
  main_image: '',
  is_active: true,
  is_featured: false,
  is_new_arrival: false,
  description_ar: '',
  description_en: '',
  ...overrides,
})

/* ─── Inline image upload cell ───────────────────────────── */
function ImageCell({ row, onChange }: { row: BulkRow; onChange: (url: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const preset   = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET

  const upload = useCallback(async (file: File) => {
    if (!cloudName || !preset) { toast.error('Cloudinary غير مُعدَّل'); return }
    const fd = new FormData()
    fd.append('file', file)
    fd.append('upload_preset', preset)
    fd.append('folder', 'elsawy')
    try {
      const res  = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: fd })
      const data = await res.json()
      if (data.error) { toast.error(`فشل الرفع: ${data.error.message}`); return }
      onChange(data.secure_url)
    } catch { toast.error('فشل الاتصال بـ Cloudinary') }
  }, [cloudName, preset, onChange])

  return (
    <div className="flex items-center justify-center w-full h-full">
      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
      {row.main_image ? (
        <button type="button" onClick={() => fileRef.current?.click()}
          className="relative w-10 h-10 rounded border border-outline-variant overflow-hidden hover:opacity-80 transition-opacity group flex-shrink-0">
          <Image src={row.main_image} alt="" fill className="object-contain p-0.5" unoptimized />
          <div className="absolute inset-0 bg-black/40 hidden group-hover:flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
          </div>
        </button>
      ) : (
        <button type="button" onClick={() => fileRef.current?.click()}
          className={`w-10 h-10 rounded border-2 border-dashed flex items-center justify-center transition-colors flex-shrink-0 ${row._imgUploading ? 'border-primary bg-primary/5' : 'border-outline-variant hover:border-primary hover:bg-primary/5'}`}>
          {row._imgUploading
            ? <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            : <svg className="w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          }
        </button>
      )}
    </div>
  )
}

/* ─── Shared cell input style ────────────────────────────── */
const cell = 'w-full h-full bg-transparent border-0 outline-none text-sm text-on-surface placeholder:text-on-surface-variant/40 px-2 py-1.5 focus:bg-primary/5 rounded transition-colors'

/* ─── Main page ──────────────────────────────────────────── */
export default function BulkAddProductsPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [rows, setRows] = useState<BulkRow[]>(() => Array.from({ length: 5 }, () => makeRow()))
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null)

  /* categories + brands */
  const { data: catData }   = useQuery({ queryKey: ['categories-select'], queryFn: () => api.get('/categories/').then(r => r.data?.results || r.data || []) })
  const { data: brandData } = useQuery({ queryKey: ['brands-select'],     queryFn: () => api.get('/brands/').then(r => r.data?.results || r.data || []) })
  const categories: { id: number; name_ar: string }[] = catData  || []
  const brands:     { id: number; name: string   }[] = brandData || []

  /* ── Row helpers ── */
  const updateRow = useCallback((id: string, patch: Partial<BulkRow>) =>
    setRows(prev => prev.map(r => r._id === id ? { ...r, ...patch } : r)), [])

  const addRows = (n: number) =>
    setRows(prev => [...prev, ...Array.from({ length: n }, () => makeRow())])

  const duplicateRow = (row: BulkRow) =>
    setRows(prev => {
      const idx = prev.findIndex(r => r._id === row._id)
      const copy = makeRow({ ...row, _id: crypto.randomUUID(), _status: 'idle', _error: '', sku: '' })
      const next = [...prev]
      next.splice(idx + 1, 0, copy)
      return next
    })

  const removeRow = (id: string) =>
    setRows(prev => prev.length > 1 ? prev.filter(r => r._id !== id) : prev)

  const clearSaved = () => setRows(prev => prev.filter(r => r._status !== 'saved'))

  /* ── Validate a single row ── */
  const validate = (r: BulkRow): string => {
    if (!r.name_ar.trim()) return 'الاسم بالعربية مطلوب'
    if (!r.sku.trim())     return 'SKU مطلوب'
    if (!r.price.trim() || isNaN(Number(r.price))) return 'السعر مطلوب'
    if (!r.category)       return 'الفئة مطلوبة'
    return ''
  }

  /* ── Submit all idle rows ── */
  const handleSubmit = async () => {
    const toSave = rows.filter(r => r._status === 'idle' || r._status === 'error')
    if (!toSave.length) { toast('لا توجد منتجات للحفظ'); return }

    // Validate first
    let hasErrors = false
    setRows(prev => prev.map(r => {
      if (r._status === 'saved') return r
      const err = validate(r)
      if (err) { hasErrors = true; return { ...r, _status: 'error', _error: err } }
      return r
    }))
    if (hasErrors) { toast.error('تحقق من الأخطاء أدناه'); return }

    setSubmitting(true)
    setProgress(0)
    let saved = 0

    const BATCH = 5
    const chunks = []
    for (let i = 0; i < toSave.length; i += BATCH) chunks.push(toSave.slice(i, i + BATCH))

    for (const chunk of chunks) {
      // Mark as saving
      setRows(prev => prev.map(r => chunk.some(c => c._id === r._id) ? { ...r, _status: 'saving' } : r))

      const payload = chunk.map(r => ({
        name_ar:       r.name_ar.trim(),
        name_en:       r.name_en.trim(),
        sku:           r.sku.trim(),
        price:         parseFloat(r.price),
        sale_price:    r.sale_price ? parseFloat(r.sale_price) : null,
        stock:         parseInt(r.stock) || 0,
        category:      r.category ? parseInt(r.category) : null,
        brand:         r.brand    ? parseInt(r.brand)    : null,
        main_image:    r.main_image || '',
        is_active:     r.is_active,
        is_featured:   r.is_featured,
        is_new_arrival:r.is_new_arrival,
        description_ar:r.description_ar,
        description_en:r.description_en,
      }))

      try {
        const res = await api.post('/admin/products/import/', { rows: payload }, { headers })
        const { created, errors: errs } = res.data

        setRows(prev => prev.map(r => {
          const chunkIdx = chunk.findIndex(c => c._id === r._id)
          if (chunkIdx === -1) return r
          const rowErr = errs?.find((e: { row: number }) => e.row === chunkIdx + 1)
          if (rowErr) return { ...r, _status: 'error', _error: JSON.stringify(rowErr.errors) }
          return { ...r, _status: 'saved', _error: '' }
        }))
        saved += created
      } catch {
        setRows(prev => prev.map(r =>
          chunk.some(c => c._id === r._id) ? { ...r, _status: 'error', _error: 'فشل الحفظ' } : r
        ))
      }

      setProgress(Math.round(((toSave.indexOf(chunk[chunk.length - 1]) + 1) / toSave.length) * 100))
    }

    if (saved > 0) {
      toast.success(t(`تم حفظ ${saved} منتج بنجاح ✓`, `${saved} products saved ✓`))
      qc.invalidateQueries({ queryKey: ['admin-products'] })
    }
    setSubmitting(false)
  }

  const idleCount  = rows.filter(r => r._status === 'idle' || r._status === 'error').length
  const savedCount = rows.filter(r => r._status === 'saved').length
  const errorCount = rows.filter(r => r._status === 'error').length

  /* ─────────────────────────── RENDER ─────────────────────────── */
  return (
    <div className="space-y-4 pb-10">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Link href="/admin/products" className="text-on-surface-variant hover:text-primary transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </Link>
            <h1 className="text-xl font-bold text-on-surface">{t('إضافة منتجات بالجملة', 'Bulk Add Products')}</h1>
          </div>
          <p className="text-sm text-on-surface-variant ps-6">
            {t(`${rows.length} صف — ${idleCount} معلق، ${savedCount} محفوظ${errorCount ? `، ${errorCount} خطأ` : ''}`,
               `${rows.length} rows — ${idleCount} pending, ${savedCount} saved${errorCount ? `, ${errorCount} errors` : ''}`)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {savedCount > 0 && (
            <button onClick={clearSaved}
              className="border border-outline-variant text-on-surface-variant px-3 py-2 rounded text-sm hover:bg-surface-low transition-colors">
              {t('مسح المحفوظة', 'Clear Saved')}
            </button>
          )}
          <button onClick={() => addRows(1)}
            className="border border-outline-variant text-on-surface px-3 py-2 rounded text-sm font-medium hover:bg-surface-low transition-colors flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            {t('صف واحد', '1 Row')}
          </button>
          <button onClick={() => addRows(10)}
            className="border border-outline-variant text-on-surface px-3 py-2 rounded text-sm font-medium hover:bg-surface-low transition-colors flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            {t('+ ١٠ صفوف', '+ 10 Rows')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || idleCount === 0}
            className="bg-primary text-white px-5 py-2 rounded text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2">
            {submitting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />{progress}%</>
              : <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>{t(`حفظ ${idleCount} منتج`, `Save ${idleCount} products`)}</>
            }
          </button>
        </div>
      </div>

      {/* ── Progress bar ── */}
      {submitting && (
        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
          <div className="h-full bg-primary transition-all duration-300 rounded-full" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* ══════════════ DESKTOP TABLE ══════════════ */}
      <div className="hidden lg:block bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-surface-low border-b border-outline-variant">
                <th className="w-8 px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-center sticky start-0 bg-surface-low z-10">#</th>
                <th className="w-12 px-1 py-2.5 text-xs font-semibold text-on-surface-variant text-center">{t('صورة','Img')}</th>
                <th className="min-w-[140px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">
                  {t('اسم عربي','Name AR')} <span className="text-red-400">*</span>
                </th>
                <th className="min-w-[140px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">{t('اسم إنجليزي','Name EN')}</th>
                <th className="min-w-[100px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">
                  SKU <span className="text-red-400">*</span>
                </th>
                <th className="min-w-[130px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">
                  {t('الفئة','Category')} <span className="text-red-400">*</span>
                </th>
                <th className="min-w-[120px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">{t('البراند','Brand')}</th>
                <th className="min-w-[90px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">
                  {t('السعر','Price')} <span className="text-red-400">*</span>
                </th>
                <th className="min-w-[90px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">{t('تخفيض','Sale')}</th>
                <th className="min-w-[70px] px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-start">{t('مخزون','Stock')}</th>
                <th className="w-8 px-1 py-2.5 text-xs font-semibold text-on-surface-variant text-center" title={t('نشط','Active')}>✓</th>
                <th className="w-8 px-1 py-2.5 text-xs font-semibold text-on-surface-variant text-center" title={t('مميز','Featured')}>★</th>
                <th className="w-8 px-1 py-2.5 text-xs font-semibold text-on-surface-variant text-center" title={t('جديد','New')}>🆕</th>
                <th className="w-20 px-2 py-2.5 text-xs font-semibold text-on-surface-variant text-center">{t('إجراءات','Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isError = row._status === 'error'
                const isSaved = row._status === 'saved'
                const isSaving= row._status === 'saving'
                return (
                  <tr key={row._id}
                    className={`border-b border-outline-variant/60 transition-colors
                      ${isSaved  ? 'bg-green-50/70' : ''}
                      ${isError  ? 'bg-red-50/70' : ''}
                      ${isSaving ? 'opacity-60' : ''}
                      ${!isSaved && !isError && !isSaving ? 'hover:bg-surface-low/50' : ''}
                    `}>

                    {/* # */}
                    <td className="px-2 py-1 text-center sticky start-0 bg-inherit z-10">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-on-surface-variant w-5 text-center">{idx + 1}</span>
                        {isSaved  && <span className="text-green-500 text-xs">✓</span>}
                        {isError  && <span className="text-red-500 text-xs" title={row._error}>⚠</span>}
                        {isSaving && <div className="w-3 h-3 border border-primary border-t-transparent rounded-full animate-spin" />}
                      </div>
                    </td>

                    {/* Image */}
                    <td className="px-1 py-1 h-12">
                      <ImageCell row={row} onChange={url => updateRow(row._id, { main_image: url, _imgUploading: false })} />
                    </td>

                    {/* name_ar */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <input className={`${cell} ${isError && !row.name_ar ? 'bg-red-50' : ''}`}
                        placeholder="الاسم بالعربية"
                        value={row.name_ar}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { name_ar: e.target.value, _status: 'idle', _error: '' })} />
                    </td>

                    {/* name_en */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <input className={cell} placeholder="Name in English"
                        value={row.name_en}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { name_en: e.target.value })} />
                    </td>

                    {/* SKU */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <input className={`${cell} font-mono ${isError && !row.sku ? 'bg-red-50' : ''}`}
                        placeholder="SKU-001"
                        value={row.sku}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { sku: e.target.value, _status: 'idle', _error: '' })} />
                    </td>

                    {/* Category */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <select className={`${cell} cursor-pointer ${isError && !row.category ? 'bg-red-50' : ''}`}
                        value={row.category}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { category: e.target.value, _status: 'idle', _error: '' })}>
                        <option value="">{t('— اختر —','— Select —')}</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
                      </select>
                    </td>

                    {/* Brand */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <select className={`${cell} cursor-pointer`}
                        value={row.brand}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { brand: e.target.value })}>
                        <option value="">{t('— بدون —','— None —')}</option>
                        {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </td>

                    {/* Price */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <input type="number" min="0" className={`${cell} ${isError && !row.price ? 'bg-red-50' : ''}`}
                        placeholder="0.00"
                        value={row.price}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { price: e.target.value, _status: 'idle', _error: '' })} />
                    </td>

                    {/* Sale Price */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <input type="number" min="0" className={cell}
                        placeholder="—"
                        value={row.sale_price}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { sale_price: e.target.value })} />
                    </td>

                    {/* Stock */}
                    <td className="px-0 py-0 h-12 border-s border-outline-variant/30">
                      <input type="number" min="0" className={cell}
                        placeholder="0"
                        value={row.stock}
                        disabled={isSaved || isSaving}
                        onChange={e => updateRow(row._id, { stock: e.target.value })} />
                    </td>

                    {/* Flags */}
                    {(['is_active','is_featured','is_new_arrival'] as const).map(flag => (
                      <td key={flag} className="px-1 py-1 text-center border-s border-outline-variant/30 h-12">
                        <input type="checkbox"
                          className="w-4 h-4 accent-primary cursor-pointer"
                          checked={row[flag]}
                          disabled={isSaved || isSaving}
                          onChange={e => updateRow(row._id, { [flag]: e.target.checked })} />
                      </td>
                    ))}

                    {/* Actions */}
                    <td className="px-1 py-1 text-center border-s border-outline-variant/30 h-12">
                      <div className="flex items-center justify-center gap-1">
                        {!isSaved && (
                          <button type="button" onClick={() => duplicateRow(row)}
                            title={t('نسخ الصف','Duplicate row')}
                            className="p-1 rounded hover:bg-surface-low text-on-surface-variant hover:text-primary transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                          </button>
                        )}
                        <button type="button" onClick={() => removeRow(row._id)}
                          title={t('حذف الصف','Remove row')}
                          className="p-1 rounded hover:bg-red-50 text-on-surface-variant hover:text-red-500 transition-colors">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                      {isError && row._error && (
                        <p className="text-[10px] text-red-500 leading-tight mt-0.5 px-1 text-start" title={row._error}>
                          {row._error.length > 24 ? row._error.slice(0, 24) + '…' : row._error}
                        </p>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Add row footer */}
        <div className="border-t border-outline-variant px-4 py-2.5 flex items-center gap-3 bg-surface-low/50">
          <span className="text-xs text-on-surface-variant">{t('إضافة صفوف:','Add rows:')}</span>
          {[1, 5, 10, 20].map(n => (
            <button key={n} onClick={() => addRows(n)}
              className="text-xs px-2.5 py-1 rounded border border-outline-variant text-on-surface hover:bg-surface-low hover:border-primary hover:text-primary transition-colors">
              +{n}
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════ MOBILE CARDS ══════════════ */}
      <div className="lg:hidden space-y-2">
        {rows.map((row, idx) => {
          const isOpen  = expandedMobile === row._id
          const isError = row._status === 'error'
          const isSaved = row._status === 'saved'
          return (
            <div key={row._id}
              className={`bg-white border rounded-lg shadow-sm overflow-hidden transition-all
                ${isSaved ? 'border-green-400' : isError ? 'border-red-400' : 'border-outline-variant'}`}>

              {/* Card header */}
              <button type="button"
                className="w-full flex items-center gap-3 px-4 py-3 text-start"
                onClick={() => setExpandedMobile(isOpen ? null : row._id)}>
                {/* Thumbnail */}
                <div className="w-9 h-9 rounded border border-outline-variant bg-surface-low flex-shrink-0 relative overflow-hidden">
                  {row.main_image
                    ? <Image src={row.main_image} alt="" fill className="object-contain p-0.5" unoptimized />
                    : <svg className="w-4 h-4 text-on-surface-variant/30 m-auto mt-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-on-surface truncate">
                    {row.name_ar || <span className="text-on-surface-variant/50 italic text-xs">{t('منتج جديد','New product')} #{idx + 1}</span>}
                  </p>
                  <p className="text-xs text-on-surface-variant truncate">{row.sku || 'SKU—'} {row.price ? `· ${row.price} ج.م` : ''}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {isSaved && <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">✓ {t('محفوظ','Saved')}</span>}
                  {isError && <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">⚠ {t('خطأ','Error')}</span>}
                  <svg className={`w-4 h-4 text-on-surface-variant transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </button>

              {/* Expanded card body */}
              {isOpen && (
                <div className="border-t border-outline-variant px-4 py-4 space-y-3">
                  {isError && row._error && (
                    <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{row._error}</p>
                  )}

                  {/* Image upload */}
                  <div className="flex items-center gap-3">
                    <ImageCell row={row} onChange={url => updateRow(row._id, { main_image: url })} />
                    <span className="text-xs text-on-surface-variant">{t('صورة المنتج','Product image')}</span>
                    {row.main_image && (
                      <button type="button" onClick={() => updateRow(row._id, { main_image: '' })}
                        className="text-xs text-red-400 hover:text-red-600 ms-auto">{t('حذف','Remove')}</button>
                    )}
                  </div>

                  {/* Fields grid */}
                  {[
                    { label: t('الاسم بالعربية *','Name AR *'), field: 'name_ar', placeholder: 'اسم المنتج' },
                    { label: t('الاسم بالإنجليزية','Name EN'),   field: 'name_en', placeholder: 'Product Name' },
                    { label: 'SKU *',                             field: 'sku',     placeholder: 'SKU-001' },
                    { label: t('السعر *','Price *'),              field: 'price',   placeholder: '0.00', type: 'number' },
                    { label: t('سعر التخفيض','Sale Price'),       field: 'sale_price', placeholder: '—', type: 'number' },
                    { label: t('المخزون','Stock'),                field: 'stock',   placeholder: '0', type: 'number' },
                  ].map(({ label, field, placeholder, type }) => (
                    <div key={field}>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">{label}</label>
                      <input
                        type={type || 'text'}
                        placeholder={placeholder}
                        value={String(row[field as keyof BulkRow])}
                        disabled={isSaved}
                        className="w-full border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
                        onChange={e => updateRow(row._id, { [field]: e.target.value, _status: 'idle', _error: '' } as Partial<BulkRow>)} />
                    </div>
                  ))}

                  {/* Category */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">{t('الفئة *','Category *')}</label>
                    <select value={row.category} disabled={isSaved}
                      className="w-full border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
                      onChange={e => updateRow(row._id, { category: e.target.value, _status: 'idle', _error: '' })}>
                      <option value="">{t('اختر فئة','Select category')}</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
                    </select>
                  </div>

                  {/* Brand */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">{t('البراند','Brand')}</label>
                    <select value={row.brand} disabled={isSaved}
                      className="w-full border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
                      onChange={e => updateRow(row._id, { brand: e.target.value })}>
                      <option value="">{t('بدون براند','No brand')}</option>
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>

                  {/* Toggles */}
                  <div className="flex gap-4 flex-wrap pt-1">
                    {([
                      { field: 'is_active',      label: t('نشط','Active') },
                      { field: 'is_featured',    label: t('مميز','Featured') },
                      { field: 'is_new_arrival', label: t('جديد','New Arrival') },
                    ] as const).map(({ field, label }) => (
                      <label key={field} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" className="w-4 h-4 accent-primary"
                          checked={row[field]} disabled={isSaved}
                          onChange={e => updateRow(row._id, { [field]: e.target.checked })} />
                        <span className="text-sm text-on-surface">{label}</span>
                      </label>
                    ))}
                  </div>

                  {/* Descriptions */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">{t('وصف عربي','Description AR')}</label>
                    <textarea rows={2} disabled={isSaved} value={row.description_ar}
                      className="w-full border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white resize-none focus:outline-none"
                      onChange={e => updateRow(row._id, { description_ar: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">{t('وصف إنجليزي','Description EN')}</label>
                    <textarea rows={2} disabled={isSaved} value={row.description_en}
                      className="w-full border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white resize-none focus:outline-none"
                      onChange={e => updateRow(row._id, { description_en: e.target.value })} />
                  </div>

                  {/* Row actions */}
                  <div className="flex gap-2 pt-1 border-t border-outline-variant">
                    {!isSaved && (
                      <button type="button" onClick={() => duplicateRow(row)}
                        className="flex-1 border border-outline-variant text-on-surface-variant py-2 rounded text-xs font-medium hover:bg-surface-low transition-colors flex items-center justify-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                        {t('نسخ','Duplicate')}
                      </button>
                    )}
                    <button type="button" onClick={() => removeRow(row._id)}
                      className="flex-1 border border-red-200 text-red-500 py-2 rounded text-xs font-medium hover:bg-red-50 transition-colors flex items-center justify-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      {t('حذف','Remove')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {/* Mobile add buttons */}
        <div className="flex gap-2">
          <button onClick={() => addRows(1)}
            className="flex-1 border border-dashed border-outline-variant rounded-lg py-3 text-sm text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            {t('منتج','Product')}
          </button>
          <button onClick={() => addRows(5)}
            className="flex-1 border border-dashed border-outline-variant rounded-lg py-3 text-sm text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            +5 {t('منتجات','products')}
          </button>
        </div>
      </div>

      {/* ── Bottom sticky save bar ── */}
      <div className="sticky bottom-0 inset-x-0 bg-white border-t border-outline-variant px-4 py-3 flex items-center justify-between gap-3 shadow-lg -mx-4 sm:-mx-5 lg:-mx-6 lg:static lg:shadow-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
        <span className="text-sm text-on-surface-variant">
          {t(`${rows.length} منتج · ${savedCount} محفوظ`,`${rows.length} products · ${savedCount} saved`)}
          {errorCount > 0 && <span className="text-red-500 ms-1">· {errorCount} {t('خطأ','errors')}</span>}
        </span>
        <button
          onClick={handleSubmit}
          disabled={submitting || idleCount === 0}
          className="bg-primary text-white px-6 py-2.5 rounded text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2">
          {submitting
            ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />{progress}%</>
            : <>{t(`حفظ ${idleCount} منتج`, `Save ${idleCount}`)}</>
          }
        </button>
      </div>
    </div>
  )
}
