'use client'
import { useState, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import Badge from '@/components/shared/Badge'
import Button from '@/components/shared/Button'
import Modal from '@/components/shared/Modal'
import Input from '@/components/shared/Input'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import toast from 'react-hot-toast'

interface Product {
  id: number; name_ar: string; name_en: string; sku: string
  price: string; sale_price?: string; stock: number
  is_active: boolean; is_featured: boolean; is_new_arrival: boolean; is_special_offer: boolean
  main_image?: string; category_name?: string
}

const CSV_TEMPLATE = `name_ar,name_en,sku,price,sale_price,stock,is_active,is_featured,is_new_arrival,description_ar,description_en
ماكينة خياطة صناعية,Industrial Sewing Machine,SKU-001,5000,,10,true,false,false,وصف عربي,English description`

export default function AdminProductsPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())

  // Modals
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [bulkFields, setBulkFields] = useState<{
    price?: string; sale_price?: string; stock?: string
    is_active?: string; is_featured?: string; is_new_arrival?: string; is_special_offer?: string
  }>({})
  const [csvText, setCsvText] = useState('')
  const [csvPreview, setCsvPreview] = useState<Record<string, string>[]>([])
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, search],
    queryFn: () => api.get('/admin/products/', { headers, params: { page, search: search || undefined } }).then(r => r.data),
    enabled: !!accessToken,
  })

  const products: Product[] = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1
  const allPageSelected = products.length > 0 && products.every(p => selected.has(p.id))

  // ── Single delete ──
  const { mutate: deleteOne } = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/products/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-products'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Bulk delete ──
  const { mutate: bulkDelete, isPending: deleting } = useMutation({
    mutationFn: () => api.post('/admin/products/bulk-delete/', { ids: Array.from(selected) }, { headers }),
    onSuccess: (res) => {
      toast.success(t(`تم حذف ${res.data.deleted} منتج`, `${res.data.deleted} products deleted`))
      setSelected(new Set())
      qc.invalidateQueries({ queryKey: ['admin-products'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Toggle single field (featured / new arrival) ──
  const { mutate: toggleField } = useMutation({
    mutationFn: ({ id, field, value }: { id: number; field: 'is_featured' | 'is_new_arrival' | 'is_special_offer'; value: boolean }) =>
      api.patch(`/admin/products/${id}/`, { [field]: value }, { headers }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-products'] }),
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Bulk update ──
  const { mutate: bulkUpdate, isPending: updating } = useMutation({
    mutationFn: () => {
      const fields: Record<string, unknown> = {}
      if (bulkFields.price !== undefined && bulkFields.price !== '') fields.price = parseFloat(bulkFields.price)
      if (bulkFields.sale_price !== undefined && bulkFields.sale_price !== '') fields.sale_price = parseFloat(bulkFields.sale_price)
      if (bulkFields.stock !== undefined && bulkFields.stock !== '') fields.stock = parseInt(bulkFields.stock)
      if (bulkFields.is_active !== undefined && bulkFields.is_active !== '') fields.is_active = bulkFields.is_active === 'true'
      if (bulkFields.is_featured !== undefined && bulkFields.is_featured !== '') fields.is_featured = bulkFields.is_featured === 'true'
      if (bulkFields.is_new_arrival !== undefined && bulkFields.is_new_arrival !== '') fields.is_new_arrival = bulkFields.is_new_arrival === 'true'
      if (bulkFields.is_special_offer !== undefined && bulkFields.is_special_offer !== '') fields.is_special_offer = bulkFields.is_special_offer === 'true'
      return api.patch('/admin/products/bulk-update/', { ids: Array.from(selected), fields }, { headers })
    },
    onSuccess: (res) => {
      toast.success(t(`تم تحديث ${res.data.updated} منتج`, `${res.data.updated} products updated`))
      setBulkEditOpen(false); setBulkFields({}); setSelected(new Set())
      qc.invalidateQueries({ queryKey: ['admin-products'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── CSV import ──
  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n').filter(Boolean)
    if (lines.length < 2) return []
    const headers = lines[0].split(',').map(h => h.trim())
    return lines.slice(1).map(line => {
      const vals = line.split(',').map(v => v.trim())
      return Object.fromEntries(headers.map((h, i) => [h, vals[i] || '']))
    })
  }

  const handleCSVFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = e => {
      const text = e.target?.result as string
      setCsvText(text)
      setCsvPreview(parseCSV(text))
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    const rows = csvPreview.map(row => ({
      ...row,
      price: parseFloat(row.price) || 0,
      sale_price: row.sale_price ? parseFloat(row.sale_price) : null,
      stock: parseInt(row.stock) || 0,
      is_active: row.is_active !== 'false',
      is_featured: row.is_featured === 'true',
      is_new_arrival: row.is_new_arrival === 'true',
    }))
    setImporting(true)
    try {
      const res = await api.post('/admin/products/import/', { rows }, { headers })
      const { created, errors } = res.data
      if (created > 0) toast.success(t(`تم استيراد ${created} منتج`, `Imported ${created} products`))
      if (errors?.length > 0) toast.error(t(`${errors.length} صفوف بها أخطاء`, `${errors.length} rows failed`))
      qc.invalidateQueries({ queryKey: ['admin-products'] })
      setImportOpen(false); setCsvText(''); setCsvPreview([])
    } catch { toast.error(t('فشل الاستيراد', 'Import failed')) }
    finally { setImporting(false) }
  }

  const toggleSelect = (id: number) => {
    const next = new Set(selected)
    if (next.has(id)) { next.delete(id) } else { next.add(id) }
    setSelected(next)
  }

  const toggleAll = () => {
    if (allPageSelected) {
      const next = new Set(selected)
      products.forEach(p => next.delete(p.id))
      setSelected(next)
    } else {
      const next = new Set(selected)
      products.forEach(p => next.add(p.id))
      setSelected(next)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('المنتجات', 'Products')}</h1>
        <div className="flex gap-2">
          <button onClick={() => setImportOpen(true)}
            className="border border-outline-variant text-on-surface px-4 py-2 rounded text-sm font-medium hover:bg-surface-low flex items-center gap-1.5 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            {t('استيراد CSV', 'Import CSV')}
          </button>
          <Link href="/admin/products/bulk">
            <button className="border border-primary text-primary px-4 py-2 rounded text-sm font-medium hover:bg-primary/5 flex items-center gap-1.5 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
              {t('إضافة بالجملة', 'Bulk Add')}
            </button>
          </Link>
          <Link href="/admin/products/new">
            <button className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90">
              + {t('منتج جديد', 'New Product')}
            </button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder={t('بحث باسم أو SKU...', 'Search by name or SKU...')}
          className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full ps-9 focus:outline-none" />
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-lg px-4 py-3">
          <span className="text-sm font-semibold text-primary">
            {t(`تم تحديد ${selected.size} منتج`, `${selected.size} selected`)}
          </span>
          <div className="flex gap-2 ms-auto">
            <button onClick={() => { setBulkFields({}); setBulkEditOpen(true) }}
              className="border border-outline-variant text-on-surface px-3 py-1.5 rounded text-sm font-medium hover:bg-surface-low flex items-center gap-1.5 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              {t('تعديل المحدد', 'Edit Selected')}
            </button>
            <button
              onClick={() => { if (confirm(t(`حذف ${selected.size} منتج؟`, `Delete ${selected.size} products?`))) bulkDelete() }}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-3 py-1.5 rounded text-sm font-medium flex items-center gap-1.5 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              {deleting ? '...' : t('حذف المحدد', 'Delete Selected')}
            </button>
            <button onClick={() => setSelected(new Set())}
              className="text-on-surface-variant hover:text-on-surface px-2 py-1.5 text-sm rounded">✕</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-low">
                <tr>
                  <th className="px-4 py-3 w-10 border-b border-outline-variant">
                    <input type="checkbox" checked={allPageSelected} onChange={toggleAll}
                      className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary cursor-pointer" />
                  </th>
                  <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('المنتج', 'Product')}</th>
                  <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">SKU</th>
                  <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('السعر', 'Price')}</th>
                  <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('المخزون', 'Stock')}</th>
                  <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 w-28 border-b border-outline-variant"></th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id} className={`border-b border-outline-variant/50 hover:bg-surface-low transition-colors ${selected.has(p.id) ? 'bg-primary/5' : ''}`}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelect(p.id)}
                        className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary cursor-pointer" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-surface-low relative overflow-hidden flex-shrink-0">
                          {p.main_image && <Image src={p.main_image} alt="" fill className="object-contain" unoptimized />}
                        </div>
                        <div>
                          <p className="font-medium text-on-surface line-clamp-1">{lang === 'ar' ? p.name_ar : p.name_en}</p>
                          {p.category_name && <p className="text-xs text-on-surface-variant">{p.category_name}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-on-surface-variant text-xs">{p.sku}</td>
                    <td className="px-4 py-3 font-bold text-primary">{formatPrice(parseFloat(p.price), lang)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={p.stock > 5 ? 'success' : p.stock > 0 ? 'warning' : 'danger'} size="sm">{p.stock}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge variant={p.is_active ? 'success' : 'gray'} size="sm">{p.is_active ? t('نشط', 'Active') : t('مخفي', 'Hidden')}</Badge>
                        {p.is_featured && <Badge variant="accent" size="sm">{t('مميز', 'Featured')}</Badge>}
                        {p.is_special_offer && <Badge variant="warning" size="sm">{t('عرض خاص', 'Special')}</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => toggleField({ id: p.id, field: 'is_featured', value: !p.is_featured })}
                          title={t('منتج مميز', 'Featured product')}
                          className={`p-1.5 rounded transition-colors ${p.is_featured ? 'text-amber-500 hover:bg-amber-50' : 'text-on-surface-variant/40 hover:bg-surface-low hover:text-amber-400'}`}>
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill={p.is_featured ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => toggleField({ id: p.id, field: 'is_new_arrival', value: !p.is_new_arrival })}
                          title={t('وصل حديثاً', 'New arrival')}
                          className={`p-1.5 rounded transition-colors ${p.is_new_arrival ? 'text-emerald-500 hover:bg-emerald-50' : 'text-on-surface-variant/40 hover:bg-surface-low hover:text-emerald-400'}`}>
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill={p.is_new_arrival ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => toggleField({ id: p.id, field: 'is_special_offer', value: !p.is_special_offer })}
                          title={t('عرض خاص', 'Special offer')}
                          className={`p-1.5 rounded transition-colors ${p.is_special_offer ? 'text-orange-500 hover:bg-orange-50' : 'text-on-surface-variant/40 hover:bg-surface-low hover:text-orange-400'}`}>
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill={p.is_special_offer ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                          </svg>
                        </button>
                        <Link href={`/admin/products/${p.id}/edit`} className="text-primary text-xs hover:underline font-medium">{t('تعديل', 'Edit')}</Link>
                        <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm delete?'))) deleteOne(p.id) }}
                          className="text-red-500 text-xs hover:underline">{t('حذف', 'Delete')}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-on-surface-variant">{t('لا توجد منتجات', 'No products')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}

      {/* ── Bulk Edit Modal ── */}
      <Modal isOpen={bulkEditOpen} onClose={() => setBulkEditOpen(false)}
        title={t(`تعديل ${selected.size} منتج`, `Edit ${selected.size} products`)}>
        <div className="space-y-4">
          <p className="text-xs text-on-surface-variant bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {t('اترك الحقل فارغاً للإبقاء على قيمته الحالية', 'Leave blank to keep current value')}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('السعر', 'Price')} type="number" value={bulkFields.price || ''}
              onChange={e => setBulkFields({ ...bulkFields, price: e.target.value })} placeholder={t('اتركه فارغاً', 'Leave blank')} />
            <Input label={t('سعر الخصم', 'Sale Price')} type="number" value={bulkFields.sale_price || ''}
              onChange={e => setBulkFields({ ...bulkFields, sale_price: e.target.value })} placeholder={t('اتركه فارغاً', 'Leave blank')} />
          </div>
          <Input label={t('المخزون', 'Stock')} type="number" value={bulkFields.stock || ''}
            onChange={e => setBulkFields({ ...bulkFields, stock: e.target.value })} placeholder={t('اتركه فارغاً', 'Leave blank')} />

          {[
            { field: 'is_active', ar: 'الحالة', en: 'Status' },
            { field: 'is_featured', ar: 'مميز', en: 'Featured' },
            { field: 'is_new_arrival', ar: 'وصل حديثاً', en: 'New Arrival' },
            { field: 'is_special_offer', ar: 'عرض خاص', en: 'Special Offer' },
          ].map(({ field, ar, en }) => (
            <div key={field}>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">{t(ar, en)}</label>
              <select value={bulkFields[field as keyof typeof bulkFields] || ''}
                onChange={e => setBulkFields({ ...bulkFields, [field]: e.target.value })}
                className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none">
                <option value="">{t('— لا تغيير —', '— No change —')}</option>
                <option value="true">{t('نعم', 'Yes')}</option>
                <option value="false">{t('لا', 'No')}</option>
              </select>
            </div>
          ))}

          <Button variant="primary" fullWidth onClick={() => bulkUpdate()} loading={updating}>
            {t('تطبيق التعديلات', 'Apply Changes')}
          </Button>
        </div>
      </Modal>

      {/* ── Import Modal ── */}
      <Modal isOpen={importOpen} onClose={() => setImportOpen(false)} title={t('استيراد منتجات CSV', 'Import Products CSV')}>
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
            <p className="font-semibold mb-1">{t('تنسيق CSV المطلوب:', 'Required CSV format:')}</p>
            <p className="font-mono text-[10px] leading-relaxed break-all">name_ar, name_en, sku, price, sale_price, stock, is_active, is_featured, is_new_arrival, description_ar, description_en</p>
          </div>

          <button onClick={() => {
            const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' })
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
            a.download = 'products_template.csv'; a.click()
          }} className="text-xs text-primary underline">
            {t('تحميل نموذج CSV', 'Download CSV Template')}
          </button>

          <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-outline-variant rounded-lg hover:border-primary cursor-pointer transition-colors">
            <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleCSVFile(f) }} />
            <svg className="w-8 h-8 text-on-surface-variant/40 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            <p className="text-xs text-on-surface-variant">{t('اختر ملف CSV', 'Choose CSV file')}</p>
          </label>

          <textarea value={csvText} onChange={e => { setCsvText(e.target.value); setCsvPreview(parseCSV(e.target.value)) }}
            rows={4} placeholder={t('أو الصق محتوى CSV هنا...', 'Or paste CSV content here...')}
            className="border border-outline-variant rounded px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none" />

          {csvPreview.length > 0 && (
            <div className="bg-surface-low border border-outline-variant rounded-lg p-3">
              <p className="text-xs font-semibold text-on-surface mb-2">
                {t(`معاينة: ${csvPreview.length} منتج`, `Preview: ${csvPreview.length} products`)}
              </p>
              <div className="overflow-x-auto max-h-40 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-outline-variant">
                    {Object.keys(csvPreview[0]).map(k => <th key={k} className="text-start py-1 px-2 text-on-surface-variant font-medium">{k}</th>)}
                  </tr></thead>
                  <tbody>{csvPreview.slice(0, 5).map((row, i) => (
                    <tr key={i} className="border-b border-outline-variant/50">
                      {Object.values(row).map((v, j) => <td key={j} className="py-1 px-2 text-on-surface truncate max-w-24">{v}</td>)}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          )}

          <Button variant="primary" fullWidth onClick={handleImport}
            loading={importing} disabled={csvPreview.length === 0}>
            {t(`استيراد ${csvPreview.length} منتج`, `Import ${csvPreview.length} products`)}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
