'use client'
import { useState, useRef } from 'react'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Modal from '@/components/shared/Modal'
import Input from '@/components/shared/Input'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import toast from 'react-hot-toast'

interface StockProduct {
  id: number; name_ar: string; name_en: string; sku: string
  stock: number; category_name: string; main_image: string
}

interface Movement {
  id: number; product_name: string; movement_type: string
  quantity: number; reference_note: string; created_at: string
}

type Tab = 'levels' | 'movements'

const MOVEMENT_LABELS: Record<string, { ar: string; en: string; color: string }> = {
  in: { ar: 'وارد', en: 'In', color: 'bg-green-50 text-green-700 border border-green-200' },
  out: { ar: 'صادر', en: 'Out', color: 'bg-red-50 text-red-700 border border-red-200' },
  adjustment: { ar: 'تعديل', en: 'Adjust', color: 'bg-blue-50 text-blue-700 border border-blue-200' },
}

const CSV_TEMPLATE = `sku,stock,movement_type,note\nSKU-001,50,adjustment,إعادة جرد\nSKU-002,100,in,استلام شحنة`

export default function AdminInventoryPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [tab, setTab] = useState<Tab>('levels')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())

  // Single adjust modal
  const [singleOpen, setSingleOpen] = useState(false)
  const [singleForm, setSingleForm] = useState({ product: '', movement_type: 'in', quantity: 0, reference_note: '' })

  // Bulk adjust modal
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkRows, setBulkRows] = useState<{ product_id: number; name: string; current: number; quantity: string; movement_type: string; note: string }[]>([])

  // CSV import modal
  const [csvOpen, setCsvOpen] = useState(false)
  const [csvText, setCsvText] = useState('')
  const [csvPreview, setCsvPreview] = useState<{ sku: string; stock: string; movement_type: string; note: string }[]>([])
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── Stock levels ──
  const { data: levelsData, isLoading: levelsLoading } = useQuery({
    queryKey: ['admin-stock-levels', search],
    queryFn: () => api.get('/admin/inventory/stock-levels/', { headers, params: { search: search || undefined } }).then(r => r.data),
    enabled: !!accessToken && tab === 'levels',
  })
  const stockProducts: StockProduct[] = levelsData?.results || []
  const allSelected = stockProducts.length > 0 && stockProducts.every(p => selected.has(p.id))

  // ── Movements ──
  const { data: movementsData, isLoading: movementsLoading } = useQuery({
    queryKey: ['admin-inventory', page],
    queryFn: () => api.get('/admin/inventory/', { headers, params: { page } }).then(r => r.data),
    enabled: !!accessToken && tab === 'movements',
  })
  const movements: Movement[] = movementsData?.results || []
  const totalPages = movementsData ? Math.ceil(movementsData.count / 20) : 1

  // ── Products for single adjust ──
  const { data: allProducts } = useQuery({
    queryKey: ['products-select'],
    queryFn: () => api.get('/admin/products/', { headers, params: { page_size: 200 } }).then(r => r.data?.results || []),
    enabled: !!accessToken && singleOpen,
  })

  // ── Single adjust ──
  const { mutate: singleAdjust, isPending: adjusting } = useMutation({
    mutationFn: () => api.post('/admin/inventory/adjust/', {
      product_id: parseInt(singleForm.product),
      movement_type: singleForm.movement_type,
      quantity: singleForm.quantity,
      reference_note: singleForm.reference_note,
    }, { headers }),
    onSuccess: () => {
      toast.success(t('تم التعديل', 'Adjusted'))
      qc.invalidateQueries({ queryKey: ['admin-stock-levels'] })
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
      setSingleOpen(false)
      setSingleForm({ product: '', movement_type: 'in', quantity: 0, reference_note: '' })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Bulk adjust ──
  const { mutate: bulkAdjust, isPending: bulkAdjusting } = useMutation({
    mutationFn: () => {
      const items = bulkRows
        .filter(r => r.quantity !== '' && parseInt(r.quantity) > 0)
        .map(r => ({
          product_id: r.product_id,
          movement_type: r.movement_type,
          quantity: parseInt(r.quantity),
          reference_note: r.note,
        }))
      return api.post('/admin/inventory/bulk-adjust/', { items }, { headers })
    },
    onSuccess: (res) => {
      const ok = res.data.results.filter((r: { error?: string }) => !r.error).length
      toast.success(t(`تم تعديل ${ok} منتج`, `${ok} products adjusted`))
      setBulkOpen(false); setSelected(new Set())
      qc.invalidateQueries({ queryKey: ['admin-stock-levels'] })
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openBulkAdjust = () => {
    const rows = stockProducts
      .filter(p => selected.has(p.id))
      .map(p => ({ product_id: p.id, name: lang === 'ar' ? p.name_ar : p.name_en, current: p.stock, quantity: '', movement_type: 'adjustment', note: '' }))
    setBulkRows(rows)
    setBulkOpen(true)
  }

  // ── CSV Import ──
  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n').filter(Boolean)
    if (lines.length < 2) return []
    const hdrs = lines[0].split(',').map(h => h.trim())
    return lines.slice(1).map(line => {
      const vals = line.split(',').map(v => v.trim())
      const obj: Record<string, string> = {}
      hdrs.forEach((h, i) => { obj[h] = vals[i] || '' })
      return obj as { sku: string; stock: string; movement_type: string; note: string }
    })
  }

  const handleCSVImport = async () => {
    setImporting(true)
    try {
      const res = await api.get('/admin/products/', { headers, params: { page_size: 500 } })
      const productMap: Record<string, { id: number; name_ar: string }> = {}
      ;(res.data?.results || []).forEach((p: { sku: string; id: number; name_ar: string }) => { productMap[p.sku] = p })

      const items = csvPreview
        .filter(r => productMap[r.sku])
        .map(r => ({
          product_id: productMap[r.sku].id,
          movement_type: r.movement_type || 'adjustment',
          quantity: parseInt(r.stock) || 0,
          reference_note: r.note || 'CSV import',
        }))

      if (items.length === 0) { toast.error(t('لم يُعثر على منتجات مطابقة للـ SKU', 'No matching SKUs found')); setImporting(false); return }

      const adjustRes = await api.post('/admin/inventory/bulk-adjust/', { items }, { headers })
      const ok = adjustRes.data.results.filter((r: { error?: string }) => !r.error).length
      toast.success(t(`تم تحديث ${ok} منتج`, `Updated ${ok} products`))
      setCsvOpen(false); setCsvText(''); setCsvPreview([])
      qc.invalidateQueries({ queryKey: ['admin-stock-levels'] })
    } catch { toast.error(t('فشل الاستيراد', 'Import failed')) }
    finally { setImporting(false) }
  }

  const toggleSelect = (id: number) => {
    const next = new Set(selected)
    if (next.has(id)) { next.delete(id) } else { next.add(id) }
    setSelected(next)
  }

  const toggleAll = () => {
    if (allSelected) {
      const n = new Set(selected); stockProducts.forEach(p => n.delete(p.id)); setSelected(n)
    } else {
      const n = new Set(selected); stockProducts.forEach(p => n.add(p.id)); setSelected(n)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('المخزون', 'Inventory')}</h1>
        <div className="flex gap-2">
          <button onClick={() => setCsvOpen(true)}
            className="border border-outline-variant text-on-surface px-4 py-2 rounded text-sm font-medium hover:bg-surface-low flex items-center gap-1.5 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            {t('استيراد CSV', 'Import CSV')}
          </button>
          <button onClick={() => setSingleOpen(true)}
            className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90">
            + {t('تعديل مخزون', 'Adjust Stock')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-low border border-outline-variant p-1 rounded-lg w-fit">
        {([['levels', t('مستوى المخزون', 'Stock Levels')], ['movements', t('سجل الحركات', 'Movement Log')]] as [Tab, string][]).map(([id, label]) => (
          <button key={id} onClick={() => { setTab(id); setSelected(new Set()) }}
            className={`px-5 py-2 rounded text-sm font-medium transition-all ${tab === id ? 'bg-white shadow-sm text-on-surface border border-outline-variant' : 'text-on-surface-variant hover:text-on-surface'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* ── STOCK LEVELS ── */}
      {tab === 'levels' && (
        <>
          <div className="relative max-w-sm">
            <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder={t('بحث...', 'Search...')}
              className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full ps-9 focus:outline-none" />
          </div>

          {selected.size > 0 && (
            <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-lg px-4 py-3">
              <span className="text-sm font-semibold text-primary">
                {t(`تم تحديد ${selected.size} منتج`, `${selected.size} selected`)}
              </span>
              <button onClick={openBulkAdjust}
                className="ms-auto bg-primary text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-primary/90 flex items-center gap-1.5 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                {t('تعديل مخزون المحدد', 'Adjust Selected Stock')}
              </button>
              <button onClick={() => setSelected(new Set())} className="text-on-surface-variant hover:text-on-surface text-sm px-2">✕</button>
            </div>
          )}

          <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
            {levelsLoading ? (
              <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-low">
                    <tr>
                      <th className="px-4 py-3 w-10 border-b border-outline-variant">
                        <input type="checkbox" checked={allSelected} onChange={toggleAll}
                          className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary cursor-pointer" />
                      </th>
                      <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('المنتج', 'Product')}</th>
                      <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">SKU</th>
                      <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الفئة', 'Category')}</th>
                      <th className="text-start px-4 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('المخزون', 'Stock')}</th>
                      <th className="px-4 py-3 w-20 border-b border-outline-variant"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockProducts.map(p => (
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
                            <p className="font-medium text-on-surface line-clamp-1">{lang === 'ar' ? p.name_ar : p.name_en}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">{p.sku}</td>
                        <td className="px-4 py-3 text-on-surface-variant">{p.category_name || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${
                            p.stock === 0 ? 'bg-red-50 text-red-700 border-red-200' : p.stock <= 5 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-green-50 text-green-700 border-green-200'
                          }`}>
                            {p.stock} {t('قطعة', 'pcs')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => {
                            setSingleForm({ product: String(p.id), movement_type: 'adjustment', quantity: p.stock, reference_note: '' })
                            setSingleOpen(true)
                          }} className="text-primary text-xs hover:underline font-medium">
                            {t('تعديل', 'Adjust')}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {stockProducts.length === 0 && (
                      <tr><td colSpan={6} className="px-5 py-12 text-center text-on-surface-variant">{t('لا توجد منتجات', 'No products')}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── MOVEMENTS LOG ── */}
      {tab === 'movements' && (
        <>
          <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
            {movementsLoading ? (
              <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-low">
                    <tr>
                      <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('المنتج', 'Product')}</th>
                      <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('النوع', 'Type')}</th>
                      <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الكمية', 'Qty')}</th>
                      <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('ملاحظة', 'Note')}</th>
                      <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('التاريخ', 'Date')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map(m => {
                      const ml = MOVEMENT_LABELS[m.movement_type] || { ar: m.movement_type, en: m.movement_type, color: 'bg-gray-50 text-gray-600 border border-gray-200' }
                      return (
                        <tr key={m.id} className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors">
                          <td className="px-5 py-3 font-medium text-on-surface">{m.product_name}</td>
                          <td className="px-5 py-3">
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${ml.color}`}>
                              {t(ml.ar, ml.en)}
                            </span>
                          </td>
                          <td className="px-5 py-3 font-bold text-on-surface">{m.quantity}</td>
                          <td className="px-5 py-3 text-on-surface-variant">{m.reference_note || '—'}</td>
                          <td className="px-5 py-3 text-on-surface-variant text-xs">{new Date(m.created_at).toLocaleDateString('ar-EG')}</td>
                        </tr>
                      )
                    })}
                    {movements.length === 0 && (
                      <tr><td colSpan={5} className="px-5 py-12 text-center text-on-surface-variant">{t('لا توجد حركات', 'No movements')}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
        </>
      )}

      {/* ── Single Adjust Modal ── */}
      <Modal isOpen={singleOpen} onClose={() => setSingleOpen(false)} title={t('تعديل مخزون', 'Adjust Stock')}>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('المنتج', 'Product')}</label>
            <select value={singleForm.product} onChange={e => setSingleForm({ ...singleForm, product: e.target.value })}
              className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none">
              <option value="">{t('اختر منتج', 'Select product')}</option>
              {(allProducts || stockProducts).map((p: StockProduct) => (
                <option key={p.id} value={p.id}>{p.name_ar} — {p.sku} ({t('مخزون', 'Stock')}: {p.stock})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('نوع الحركة', 'Type')}</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(MOVEMENT_LABELS).map(([k, v]) => (
                <button key={k} type="button" onClick={() => setSingleForm({ ...singleForm, movement_type: k })}
                  className={`py-2 rounded text-sm font-medium border transition-all ${singleForm.movement_type === k ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant text-on-surface-variant hover:border-primary/50'}`}>
                  {t(v.ar, v.en)}
                </button>
              ))}
            </div>
          </div>
          <Input label={t('الكمية', 'Quantity')} type="number" min="0"
            value={String(singleForm.quantity)}
            onChange={e => setSingleForm({ ...singleForm, quantity: parseInt(e.target.value) || 0 })} />
          <Input label={t('ملاحظة', 'Note')} value={singleForm.reference_note}
            onChange={e => setSingleForm({ ...singleForm, reference_note: e.target.value })} />
          <Button variant="primary" fullWidth onClick={() => singleAdjust()} loading={adjusting}
            disabled={!singleForm.product}>
            {t('تأكيد التعديل', 'Confirm')}
          </Button>
        </div>
      </Modal>

      {/* ── Bulk Adjust Modal ── */}
      <Modal isOpen={bulkOpen} onClose={() => setBulkOpen(false)}
        title={t(`تعديل مخزون ${bulkRows.length} منتج`, `Adjust ${bulkRows.length} products`)}>
        <div className="space-y-3">
          <p className="text-xs text-on-surface-variant bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            {t('حدد نوع الحركة والكمية لكل منتج. اتركه فارغاً لتخطيه.', 'Set type and quantity for each product. Leave blank to skip.')}
          </p>

          <div className="flex items-center gap-2">
            <span className="text-xs text-on-surface-variant">{t('تطبيق على الكل:', 'Apply to all:')}</span>
            {Object.entries(MOVEMENT_LABELS).map(([k, v]) => (
              <button key={k} type="button"
                onClick={() => setBulkRows(rows => rows.map(r => ({ ...r, movement_type: k })))}
                className="text-xs px-2 py-1 rounded border border-outline-variant hover:border-primary hover:text-primary transition-colors text-on-surface-variant">
                {t(v.ar, v.en)}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto space-y-2">
            {bulkRows.map((row, i) => (
              <div key={row.product_id} className="bg-surface-low border border-outline-variant rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-on-surface truncate flex-1">{row.name}</p>
                  <span className={`text-xs font-bold ms-2 px-2 py-0.5 rounded-full flex-shrink-0 border ${
                    row.current === 0 ? 'bg-red-50 text-red-700 border-red-200' : row.current <= 5 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-green-50 text-green-700 border-green-200'
                  }`}>{t('الحالي', 'Current')}: {row.current}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select value={row.movement_type}
                    onChange={e => setBulkRows(rows => rows.map((r, j) => j === i ? { ...r, movement_type: e.target.value } : r))}
                    className="border border-outline-variant rounded px-2 py-1.5 text-xs focus:ring-1 focus:ring-primary bg-white focus:outline-none">
                    {Object.entries(MOVEMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{t(v.ar, v.en)}</option>)}
                  </select>
                  <input type="number" min="0" placeholder={t('الكمية', 'Qty')} value={row.quantity}
                    onChange={e => setBulkRows(rows => rows.map((r, j) => j === i ? { ...r, quantity: e.target.value } : r))}
                    className="border border-outline-variant rounded px-2 py-1.5 text-xs focus:ring-1 focus:ring-primary bg-white focus:outline-none" />
                  <input type="text" placeholder={t('ملاحظة', 'Note')} value={row.note}
                    onChange={e => setBulkRows(rows => rows.map((r, j) => j === i ? { ...r, note: e.target.value } : r))}
                    className="border border-outline-variant rounded px-2 py-1.5 text-xs focus:ring-1 focus:ring-primary bg-white focus:outline-none" />
                </div>
              </div>
            ))}
          </div>

          <Button variant="primary" fullWidth onClick={() => bulkAdjust()} loading={bulkAdjusting}>
            {t('تطبيق تعديلات المخزون', 'Apply Stock Adjustments')}
          </Button>
        </div>
      </Modal>

      {/* ── CSV Import Modal ── */}
      <Modal isOpen={csvOpen} onClose={() => setCsvOpen(false)} title={t('استيراد مخزون CSV', 'Import Stock CSV')}>
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
            <p className="font-semibold mb-1">{t('تنسيق CSV:', 'CSV Format:')}</p>
            <p className="font-mono text-[10px]">sku, stock, movement_type (in/out/adjustment), note</p>
          </div>

          <button onClick={() => {
            const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' })
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
            a.download = 'stock_template.csv'; a.click()
          }} className="text-xs text-primary underline">
            {t('تحميل نموذج CSV', 'Download CSV Template')}
          </button>

          <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-outline-variant rounded-lg hover:border-primary cursor-pointer transition-colors">
            <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = ev => { const txt = ev.target?.result as string; setCsvText(txt); setCsvPreview(parseCSV(txt) as typeof csvPreview) }; r.readAsText(f) } }} />
            <svg className="w-7 h-7 text-on-surface-variant/40 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            <p className="text-xs text-on-surface-variant">{t('اختر ملف CSV', 'Choose CSV file')}</p>
          </label>

          <textarea value={csvText} onChange={e => { setCsvText(e.target.value); setCsvPreview(parseCSV(e.target.value) as typeof csvPreview) }}
            rows={4} placeholder="sku,stock,movement_type,note"
            className="border border-outline-variant rounded px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none" />

          {csvPreview.length > 0 && (
            <div className="bg-surface-low border border-outline-variant rounded-lg p-3">
              <p className="text-xs font-semibold text-on-surface mb-2">{t(`معاينة: ${csvPreview.length} صف`, `Preview: ${csvPreview.length} rows`)}</p>
              <div className="overflow-x-auto max-h-36 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-outline-variant">
                    {['sku', 'stock', 'movement_type', 'note'].map(k => <th key={k} className="text-start py-1 px-2 text-on-surface-variant font-medium">{k}</th>)}
                  </tr></thead>
                  <tbody>{csvPreview.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-b border-outline-variant/50">
                      <td className="py-1 px-2 font-mono text-on-surface">{r.sku}</td>
                      <td className="py-1 px-2 font-bold text-on-surface">{r.stock}</td>
                      <td className="py-1 px-2 text-on-surface">{r.movement_type}</td>
                      <td className="py-1 px-2 text-on-surface-variant">{r.note}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          )}

          <Button variant="primary" fullWidth onClick={handleCSVImport}
            loading={importing} disabled={csvPreview.length === 0}>
            {t(`تطبيق على ${csvPreview.length} منتج`, `Apply to ${csvPreview.length} products`)}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
