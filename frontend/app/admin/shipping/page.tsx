'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import * as XLSX from 'xlsx'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { PencilIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline'

// ─── Types ────────────────────────────────────────────────────────────────────
interface ShippingZone {
  id: number
  country: string
  state: string
  price: string
  estimated_days: string
  is_active: boolean
}

interface PreviewRow {
  rowNum: number
  country: string
  state: string
  price: string
  estimated_days: string
  is_active: boolean
  status: 'valid' | 'error'
  error?: string
  will_update: boolean   // true if (country+state) already exists in DB
}

interface BulkResult {
  created: number
  updated: number
  errors: { row: number; error: string }[]
}

// ─── Constants ────────────────────────────────────────────────────────────────
const EMPTY: Omit<ShippingZone, 'id'> = {
  country: '', state: '', price: '', estimated_days: '', is_active: true,
}

const EGYPT_GOVS = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحيرة', 'الفيوم',
  'الغربية', 'الإسماعيلية', 'المنوفية', 'المنيا', 'القليوبية', 'الوادي الجديد',
  'السويس', 'أسوان', 'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'الشرقية',
  'جنوب سيناء', 'شمال سيناء', 'سوهاج', 'قنا', 'كفر الشيخ', 'مطروح',
  'الأقصر', 'البحر الأحمر',
]

// Prices used in the template sample data
const SAMPLE_PRICES: Record<string, number> = {
  'القاهرة': 30, 'الجيزة': 30, 'الإسكندرية': 35, 'الدقهلية': 40,
  'البحيرة': 40, 'الفيوم': 45, 'الغربية': 40, 'الإسماعيلية': 40,
  'المنوفية': 40, 'المنيا': 50, 'القليوبية': 35, 'الوادي الجديد': 75,
  'السويس': 45, 'أسوان': 60, 'أسيوط': 55, 'بني سويف': 45,
  'بورسعيد': 45, 'دمياط': 40, 'الشرقية': 40, 'جنوب سيناء': 70,
  'شمال سيناء': 65, 'سوهاج': 55, 'قنا': 55, 'كفر الشيخ': 45,
  'مطروح': 70, 'الأقصر': 60, 'البحر الأحمر': 70,
}

const inputCls = 'border border-outline-variant rounded px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white w-full'
const labelCls = 'block text-xs font-semibold text-on-surface-variant uppercase tracking-widest mb-1.5'

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getErrMsg(err: unknown): string {
  const e = err as { response?: { data?: Record<string, unknown> | string } }
  if (!e?.response?.data) return 'حدث خطأ في الاتصال'
  const d = e.response.data
  if (typeof d === 'string') return d
  const msgs = Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
  return msgs.join(' | ')
}

function parseIsActive(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw
  if (typeof raw === 'number') return raw !== 0
  const s = String(raw ?? '').trim().toLowerCase()
  return ['yes', 'true', '1', 'نعم', 'y', 'active', 'مفعل', 'مفعّل'].includes(s)
}

function validatePrice(raw: unknown): { ok: boolean; value: string; error?: string } {
  const str = String(raw ?? '').trim()
  if (!str) return { ok: false, value: '', error: 'السعر مطلوب' }
  const n = parseFloat(str)
  if (isNaN(n) || n < 0) return { ok: false, value: str, error: `سعر غير صالح: "${str}"` }
  return { ok: true, value: n.toFixed(2) }
}

// ─── Template generator (pure client-side) ────────────────────────────────────
function downloadTemplate() {
  const header = [
    'البلد / Country',
    'المحافظة/الولاية / State',
    'سعر الشحن (ج.م) / Price (EGP)',
    'مدة التوصيل / Estimated Days',
    'نشط؟ / Is Active (yes / no)',
  ]
  const rows: (string | number)[][] = [
    header,
    ...EGYPT_GOVS.map((gov) => [
      'Egypt',
      gov,
      SAMPLE_PRICES[gov] ?? 50,
      '2-3 أيام',
      'yes',
    ]),
  ]

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = [
    { wch: 22 }, { wch: 28 }, { wch: 22 }, { wch: 22 }, { wch: 22 },
  ]

  // Bold the header row using a simple cell style approach
  for (let c = 0; c < header.length; c++) {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c })
    if (ws[cellRef]) ws[cellRef].s = { font: { bold: true } }
  }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Shipping Zones')
  XLSX.writeFile(wb, 'shipping-zones-template.xlsx')
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminShippingPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const tokenRef = useRef(accessToken)
  useEffect(() => { tokenRef.current = accessToken }, [accessToken])
  const authHeaders = () => ({ Authorization: `Bearer ${tokenRef.current}` })

  // ── Single-zone form state ──────────────────────────────────────────────────
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ShippingZone | null>(null)
  const [form, setForm] = useState({ ...EMPTY })
  const formRef = useRef(form)
  useEffect(() => { formRef.current = form }, [form])
  const [search, setSearch] = useState('')

  // ── Import panel state ─────────────────────────────────────────────────────
  const [showImport, setShowImport] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [previewRows, setPreviewRows] = useState<PreviewRow[] | null>(null)
  const [fileName, setFileName] = useState('')
  const [bulkResult, setBulkResult] = useState<BulkResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Fetch zones ────────────────────────────────────────────────────────────
  const { data, isLoading } = useQuery({
    queryKey: ['admin-shipping-zones'],
    queryFn: () =>
      api.get('/admin/shipping-zones/', { headers: authHeaders() })
        .then(r => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const zones: ShippingZone[] = data || []

  // Set of "country::state" combos already in DB — used for preview "will update" flag
  const existingKeys = new Set(zones.map(z => `${z.country}::${z.state}`))

  const filtered = zones.filter(z =>
    z.country.toLowerCase().includes(search.toLowerCase()) ||
    z.state.toLowerCase().includes(search.toLowerCase())
  )
  const grouped = filtered.reduce((acc: Record<string, ShippingZone[]>, z) => {
    if (!acc[z.country]) acc[z.country] = []
    acc[z.country].push(z)
    return acc
  }, {})

  // ── Single-zone mutations ──────────────────────────────────────────────────
  const save = useMutation({
    mutationFn: () => {
      const h = { headers: authHeaders() }
      const payload = formRef.current
      return editing
        ? api.patch(`/admin/shipping-zones/${editing.id}/`, payload, h)
        : api.post('/admin/shipping-zones/', payload, h)
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrMsg(err)),
  })

  const del = useMutation({
    mutationFn: (id: number) =>
      api.delete(`/admin/shipping-zones/${id}/`, { headers: authHeaders() }),
    onSuccess: () => {
      toast.success(t('تم الحذف', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] })
    },
    onError: (err) => toast.error(getErrMsg(err)),
  })

  const toggle = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      api.patch(`/admin/shipping-zones/${id}/`, { is_active }, { headers: authHeaders() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] }),
    onError: (err) => toast.error(getErrMsg(err)),
  })

  // ── Bulk import mutation ───────────────────────────────────────────────────
  const bulkImport = useMutation({
    mutationFn: (zones: object[]) =>
      api.post('/admin/shipping-zones/bulk/', { zones }, { headers: authHeaders() })
        .then(r => r.data as BulkResult),
    onSuccess: (result) => {
      setBulkResult(result)
      qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] })
      if (result.errors.length === 0) {
        toast.success(
          t(
            `تم: ${result.created} مضاف، ${result.updated} محدّث`,
            `Done: ${result.created} created, ${result.updated} updated`,
          )
        )
      } else {
        toast.error(t(`${result.errors.length} صف بها أخطاء`, `${result.errors.length} rows had errors`))
      }
    },
    onError: (err) => toast.error(getErrMsg(err)),
  })

  // ── Parse Excel file ───────────────────────────────────────────────────────
  const parseFile = useCallback(
    (file: File) => {
      if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
        toast.error(t('يرجى رفع ملف Excel (.xlsx / .xls)', 'Please upload an Excel file (.xlsx / .xls)'))
        return
      }
      setFileName(file.name)
      setBulkResult(null)

      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const buffer = new Uint8Array(e.target!.result as ArrayBuffer)
          const wb = XLSX.read(buffer, { type: 'array' })
          const ws = wb.Sheets[wb.SheetNames[0]]
          // header:1 → each row is an array; skip the header row
          const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' })

          if (rawRows.length < 2) {
            toast.error(t('الملف فارغ أو لا يحتوي على بيانات', 'File is empty or has no data'))
            return
          }

          const dataRows = rawRows.slice(1).filter(row =>
            (row as unknown[]).some(cell => String(cell).trim() !== '')
          )

          const parsed: PreviewRow[] = dataRows.map((row, idx) => {
            const r = row as unknown[]
            const country = String(r[0] ?? '').trim()
            const state   = String(r[1] ?? '').trim()
            const rawPrice = r[2]
            const estimated_days = String(r[3] ?? '').trim()
            const is_active = parseIsActive(r[4] ?? 'yes')
            const rowNum = idx + 2 // 1-indexed, +1 for header

            if (!country || !state) {
              return {
                rowNum, country, state,
                price: String(rawPrice ?? ''),
                estimated_days, is_active,
                status: 'error' as const,
                error: 'البلد والمحافظة مطلوبان',
                will_update: false,
              }
            }

            const priceResult = validatePrice(rawPrice)
            if (!priceResult.ok) {
              return {
                rowNum, country, state,
                price: priceResult.value,
                estimated_days, is_active,
                status: 'error' as const,
                error: priceResult.error,
                will_update: false,
              }
            }

            return {
              rowNum, country, state,
              price: priceResult.value,
              estimated_days, is_active,
              status: 'valid' as const,
              will_update: existingKeys.has(`${country}::${state}`),
            }
          })

          setPreviewRows(parsed)
        } catch (ex) {
          console.error(ex)
          toast.error(t('تعذّر قراءة الملف. تأكد أنه ملف Excel صحيح', 'Could not read file. Make sure it is a valid Excel file'))
        }
      }
      reader.readAsArrayBuffer(file)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [existingKeys]
  )

  // ── Drag & drop handlers ───────────────────────────────────────────────────
  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) parseFile(file)
    },
    [parseFile]
  )

  // ── Confirm import ─────────────────────────────────────────────────────────
  function confirmImport() {
    if (!previewRows) return
    const valid = previewRows.filter(r => r.status === 'valid').map(r => ({
      country: r.country,
      state: r.state,
      price: r.price,
      estimated_days: r.estimated_days,
      is_active: r.is_active,
    }))
    if (valid.length === 0) {
      toast.error(t('لا توجد صفوف صحيحة للاستيراد', 'No valid rows to import'))
      return
    }
    bulkImport.mutate(valid)
  }

  function resetImport() {
    setPreviewRows(null)
    setFileName('')
    setBulkResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const openNew = () => { setEditing(null); setForm({ ...EMPTY }); setOpen(true) }
  const openEdit = (z: ShippingZone) => {
    setEditing(z)
    setForm({ country: z.country, state: z.state, price: z.price, estimated_days: z.estimated_days, is_active: z.is_active })
    setOpen(true)
  }

  // ── Preview stats ──────────────────────────────────────────────────────────
  const validCount   = previewRows?.filter(r => r.status === 'valid' && !r.will_update).length ?? 0
  const updateCount  = previewRows?.filter(r => r.status === 'valid' &&  r.will_update).length ?? 0
  const errorCount   = previewRows?.filter(r => r.status === 'error').length ?? 0

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-on-surface">{t('مناطق الشحن', 'Shipping Zones')}</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            {zones.length} {t('منطقة', 'zones')} ·{' '}
            {t('يتحكم في أسعار الشحن لكل دولة ومحافظة', 'Controls shipping prices per country & region')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Excel import toggle */}
          <button
            onClick={() => { setShowImport(v => !v); resetImport() }}
            className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-medium border transition-colors ${
              showImport
                ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                : 'border-outline-variant text-on-surface hover:bg-surface-low'
            }`}
          >
            {/* Excel icon */}
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 7V3.5L18.5 9H13zm-4.5 5.5l1.5 2.5-1.5 2.5H10l1-1.7-1-1.8h1.5zm3 0H13l-1 1.8 1 1.7h-1.5l-1.5-2.5 1.5-2.5H11.5z"/>
            </svg>
            {showImport ? t('إخفاء الاستيراد', 'Hide Import') : t('استيراد من Excel', 'Import from Excel')}
          </button>

          {/* Add single zone */}
          <button
            onClick={openNew}
            className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90 flex items-center gap-2 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            {t('إضافة منطقة', 'Add Zone')}
          </button>
        </div>
      </div>

      {/* ── Excel Import Panel ─────────────────────────────────────────────── */}
      {showImport && (
        <div className="bg-white border border-emerald-200 rounded-xl shadow-card overflow-hidden">
          {/* Panel header */}
          <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-emerald-700" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 7V3.5L18.5 9H13zm-4.5 5.5l1.5 2.5-1.5 2.5H10l1-1.7-1-1.8h1.5zm3 0H13l-1 1.8 1 1.7h-1.5l-1.5-2.5 1.5-2.5H11.5z"/>
              </svg>
              <span className="font-bold text-emerald-800">{t('استيراد مناطق الشحن من Excel', 'Import Shipping Zones from Excel')}</span>
            </div>
            {/* Download template button */}
            <button
              onClick={downloadTemplate}
              className="flex items-center gap-2 text-sm bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-lg font-medium transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              {t('تحميل القالب', 'Download Template')}
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Step indicators */}
            <div className="flex items-center gap-0 text-xs font-medium">
              {[
                { num: '1', label: t('حمّل القالب', 'Download Template'), done: true },
                { num: '2', label: t('ملّئ البيانات', 'Fill Data'), done: !!previewRows },
                { num: '3', label: t('ارفع الملف', 'Upload File'), done: !!previewRows },
                { num: '4', label: t('راجع المعاينة', 'Review Preview'), done: !!bulkResult },
                { num: '5', label: t('تأكيد الاستيراد', 'Confirm Import'), done: !!bulkResult },
              ].map((step, i, arr) => (
                <div key={i} className="flex items-center">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                    step.done
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-surface-low text-on-surface-variant'
                  }`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                      step.done ? 'bg-emerald-600 text-white' : 'bg-outline-variant/30 text-on-surface-variant'
                    }`}>
                      {step.done ? '✓' : step.num}
                    </span>
                    {step.label}
                  </div>
                  {i < arr.length - 1 && (
                    <div className="w-6 h-px bg-outline-variant mx-1" />
                  )}
                </div>
              ))}
            </div>

            {/* ── File drop zone ── */}
            {!previewRows && (
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all select-none ${
                  isDragging
                    ? 'border-emerald-400 bg-emerald-50 scale-[1.01]'
                    : 'border-outline-variant hover:border-emerald-300 hover:bg-emerald-50/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) parseFile(file)
                  }}
                />
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center">
                    <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-base font-bold text-on-surface">
                      {t('اسحب وأفلت ملف Excel هنا', 'Drag & drop Excel file here')}
                    </p>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {t('أو اضغط للاختيار من جهازك', 'or click to browse your device')}
                    </p>
                    <p className="text-xs text-on-surface-variant/60 mt-2">
                      {t('يدعم: .xlsx, .xls, .csv', 'Supports: .xlsx, .xls, .csv')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ── Preview table ── */}
            {previewRows && !bulkResult && (
              <div className="space-y-4">
                {/* Stats bar */}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-on-surface-variant">
                    📄 {fileName}
                  </span>
                  <span className="text-xs bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full font-semibold">
                    ✅ {validCount} {t('سيُضاف', 'to create')}
                  </span>
                  {updateCount > 0 && (
                    <span className="text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full font-semibold">
                      🔄 {updateCount} {t('سيُحدَّث', 'to update')}
                    </span>
                  )}
                  {errorCount > 0 && (
                    <span className="text-xs bg-red-100 text-red-700 px-2.5 py-1 rounded-full font-semibold">
                      ❌ {errorCount} {t('أخطاء', 'errors')}
                    </span>
                  )}
                  <span className="text-xs text-on-surface-variant ms-auto">
                    {t('الإجمالي', 'Total')}: {previewRows.length} {t('صف', 'rows')}
                  </span>
                </div>

                {/* Preview table */}
                <div className="border border-outline-variant rounded-xl overflow-hidden">
                  <div className="overflow-x-auto max-h-96 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-surface-low sticky top-0 z-10">
                        <tr>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">#</th>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('البلد', 'Country')}</th>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('المحافظة', 'State')}</th>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('السعر (ج.م)', 'Price (EGP)')}</th>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('مدة التوصيل', 'Est. Days')}</th>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('نشط', 'Active')}</th>
                          <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('الحالة', 'Status')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewRows.map((row) => (
                          <tr
                            key={row.rowNum}
                            className={`border-b border-outline-variant/40 last:border-0 ${
                              row.status === 'error'
                                ? 'bg-red-50'
                                : row.will_update
                                ? 'bg-amber-50/60'
                                : 'hover:bg-surface-low'
                            }`}
                          >
                            <td className="px-4 py-2 text-on-surface-variant font-mono text-xs">{row.rowNum}</td>
                            <td className="px-4 py-2 font-medium text-on-surface">{row.country || <span className="text-red-400 italic">—</span>}</td>
                            <td className="px-4 py-2 text-on-surface">{row.state || <span className="text-red-400 italic">—</span>}</td>
                            <td className="px-4 py-2 font-bold text-primary">{row.price ? `${row.price} ج.م` : <span className="text-red-400">—</span>}</td>
                            <td className="px-4 py-2 text-on-surface-variant">{row.estimated_days || '—'}</td>
                            <td className="px-4 py-2">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                row.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                              }`}>
                                {row.is_active ? t('نعم', 'Yes') : t('لا', 'No')}
                              </span>
                            </td>
                            <td className="px-4 py-2">
                              {row.status === 'error' ? (
                                <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                                  <span>❌</span> {row.error}
                                </span>
                              ) : row.will_update ? (
                                <span className="text-xs text-amber-600 font-medium">🔄 {t('سيُحدَّث', 'Update')}</span>
                              ) : (
                                <span className="text-xs text-emerald-600 font-medium">✅ {t('جديد', 'New')}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={confirmImport}
                    disabled={bulkImport.isPending || (validCount + updateCount) === 0}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors"
                  >
                    {bulkImport.isPending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                    )}
                    {t(
                      `تأكيد استيراد ${validCount + updateCount} منطقة`,
                      `Confirm Import (${validCount + updateCount} zones)`,
                    )}
                  </button>
                  <button
                    onClick={resetImport}
                    className="text-sm text-on-surface-variant hover:text-on-surface font-medium px-3 py-2.5 rounded-lg hover:bg-surface-low transition-colors"
                  >
                    {t('رفع ملف آخر', 'Upload Different File')}
                  </button>
                  {errorCount > 0 && (
                    <p className="text-xs text-on-surface-variant ms-auto">
                      {t(`سيتم تخطي ${errorCount} صف بها أخطاء`, `${errorCount} error rows will be skipped`)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ── Import result ── */}
            {bulkResult && (
              <div className={`rounded-xl border p-5 space-y-3 ${
                bulkResult.errors.length === 0
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}>
                <h3 className="font-bold text-on-surface flex items-center gap-2">
                  {bulkResult.errors.length === 0 ? '✅' : '⚠️'}
                  {t('نتيجة الاستيراد', 'Import Result')}
                </h3>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-emerald-700">
                      {bulkResult.created} {t('منطقة مضافة', 'zones created')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-amber-500" />
                    <span className="font-semibold text-amber-700">
                      {bulkResult.updated} {t('منطقة محدّثة', 'zones updated')}
                    </span>
                  </div>
                  {bulkResult.errors.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-red-500" />
                      <span className="font-semibold text-red-700">
                        {bulkResult.errors.length} {t('أخطاء', 'errors')}
                      </span>
                    </div>
                  )}
                </div>
                {bulkResult.errors.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {bulkResult.errors.map((e, i) => (
                      <p key={i} className="text-xs text-red-600">
                        {t(`صف ${e.row}`, `Row ${e.row}`)}: {e.error}
                      </p>
                    ))}
                  </div>
                )}
                <button
                  onClick={resetImport}
                  className="text-sm text-emerald-700 font-medium hover:underline"
                >
                  {t('استيراد ملف آخر', 'Import Another File')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Search ─────────────────────────────────────────────────────────── */}
      <div className="relative max-w-sm">
        <svg
          className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant"
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={t('ابحث بالبلد أو المحافظة...', 'Search by country or state...')}
          className="border border-outline-variant rounded ps-10 pe-4 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white w-full"
        />
      </div>

      {/* ── Zones grouped by country ────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="text-center py-20 bg-white border-2 border-dashed border-outline-variant rounded-lg">
          <svg className="w-12 h-12 text-outline-variant mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
              d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-on-surface-variant font-medium mb-4">
            {t('لا توجد مناطق شحن بعد', 'No shipping zones yet')}
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => { setShowImport(true); resetImport() }}
              className="border border-emerald-400 text-emerald-700 font-semibold text-sm px-5 py-2.5 rounded hover:bg-emerald-50 transition-colors"
            >
              {t('استيراد من Excel', 'Import from Excel')}
            </button>
            <button
              onClick={openNew}
              className="bg-primary text-white font-semibold text-sm px-6 py-2.5 rounded hover:bg-primary/90 transition-colors"
            >
              {t('+ أضف أول منطقة', 'Add First Zone')}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([country, czones]) => (
            <div key={country} className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
              <div className="bg-surface-low border-b border-outline-variant px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <svg className="w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064" />
                  </svg>
                  <span className="font-bold text-on-surface">{country}</span>
                  <span className="text-xs text-on-surface-variant bg-white border border-outline-variant px-2 py-0.5 rounded-full">
                    {czones.length} {t('منطقة', 'zones')}
                  </span>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead className="border-b border-outline-variant">
                  <tr>
                    <th className="text-start px-5 py-2.5 text-xs text-on-surface-variant font-semibold uppercase tracking-wider">{t('المحافظة / الولاية', 'State / Governorate')}</th>
                    <th className="text-start px-5 py-2.5 text-xs text-on-surface-variant font-semibold uppercase tracking-wider">{t('سعر الشحن', 'Shipping Price')}</th>
                    <th className="text-start px-5 py-2.5 text-xs text-on-surface-variant font-semibold uppercase tracking-wider">{t('مدة التوصيل', 'Delivery Time')}</th>
                    <th className="text-start px-5 py-2.5 text-xs text-on-surface-variant font-semibold uppercase tracking-wider">{t('الحالة', 'Status')}</th>
                    <th className="px-5 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {czones.map(z => (
                    <tr key={z.id} className={`border-b border-outline-variant/50 hover:bg-surface-low transition-colors ${!z.is_active ? 'opacity-50' : ''}`}>
                      <td className="px-5 py-3 font-medium text-on-surface">{z.state}</td>
                      <td className="px-5 py-3">
                        <span className="font-bold text-primary">{parseFloat(z.price).toLocaleString()} {t('ج.م', 'EGP')}</span>
                      </td>
                      <td className="px-5 py-3 text-on-surface-variant">{z.estimated_days || '—'}</td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => toggle.mutate({ id: z.id, is_active: !z.is_active })}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                            z.is_active
                              ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                              : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {z.is_active ? t('مفعّل', 'Active') : t('معطّل', 'Inactive')}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => openEdit(z)}
                            className="w-8 h-8 rounded hover:bg-surface-low flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors border border-transparent hover:border-outline-variant"
                          >
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm delete?'))) del.mutate(z.id) }}
                            className="w-8 h-8 rounded hover:bg-red-50 flex items-center justify-center text-on-surface-variant hover:text-red-500 transition-colors border border-transparent hover:border-red-200"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {/* ── Single-zone Modal ───────────────────────────────────────────────── */}
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        size="md"
        title={editing ? t('تعديل منطقة الشحن', 'Edit Shipping Zone') : t('إضافة منطقة شحن', 'Add Shipping Zone')}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{t('الدولة', 'Country')} *</label>
              <input
                list="countries-list"
                value={form.country}
                onChange={e => setForm({ ...form, country: e.target.value })}
                className={inputCls}
                placeholder="Egypt"
              />
              <datalist id="countries-list">
                {['Egypt', 'Saudi Arabia', 'UAE', 'Kuwait', 'Qatar', 'Bahrain', 'Jordan', 'Libya', 'Sudan', 'Other'].map(c => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={labelCls}>{t('المحافظة / الولاية', 'State / Governorate')} *</label>
              <input
                list="states-list"
                value={form.state}
                onChange={e => setForm({ ...form, state: e.target.value })}
                className={inputCls}
                placeholder={t('القاهرة', 'Cairo')}
              />
              <datalist id="states-list">
                {form.country === 'Egypt' && EGYPT_GOVS.map(s => <option key={s} value={s} />)}
                {form.country === 'Saudi Arabia' && ['Riyadh', 'Jeddah', 'Mecca', 'Medina', 'Dammam', 'Khobar', 'Tabuk', 'Abha'].map(s => <option key={s} value={s} />)}
                {form.country === 'UAE' && ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain'].map(s => <option key={s} value={s} />)}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{t('سعر الشحن (ج.م)', 'Shipping Price (EGP)')} *</label>
              <input
                type="number" min="0" step="0.5"
                value={form.price}
                onChange={e => setForm({ ...form, price: e.target.value })}
                className={inputCls}
                placeholder="50"
              />
            </div>
            <div>
              <label className={labelCls}>{t('مدة التوصيل', 'Delivery Time')}</label>
              <input
                value={form.estimated_days}
                onChange={e => setForm({ ...form, estimated_days: e.target.value })}
                className={inputCls}
                placeholder={t('2-3 أيام', '2-3 days')}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setForm({ ...form, is_active: !form.is_active })}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-colors ${
              form.is_active ? 'border-green-400 bg-green-50' : 'border-outline-variant bg-surface-low'
            }`}
          >
            <span className={`text-sm font-semibold ${form.is_active ? 'text-green-700' : 'text-on-surface-variant'}`}>
              {form.is_active ? t('✓ مفعّل', '✓ Active') : t('○ معطّل', '○ Inactive')}
            </span>
            <div className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${form.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
              <div
                className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
                style={{ insetInlineStart: form.is_active ? '22px' : '2px' }}
              />
            </div>
          </button>

          <button
            onClick={() => save.mutate()}
            disabled={save.isPending || !form.country || !form.state || !form.price}
            className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-3 rounded text-sm transition-colors flex items-center justify-center gap-2"
          >
            {save.isPending
              ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : (editing ? t('حفظ التعديلات', 'Save Changes') : t('إضافة المنطقة', 'Add Zone'))}
          </button>
        </div>
      </Modal>
    </div>
  )
}
