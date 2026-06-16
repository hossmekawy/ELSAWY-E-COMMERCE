'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import Modal from '@/components/shared/Modal'
import Button from '@/components/shared/Button'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

interface Coupon {
  id: number
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: string
  min_order_value: string
  max_uses: number
  used_count: number
  is_active: boolean
  valid_from: string
  valid_until: string | null
}

const EMPTY_FORM = {
  code: '',
  discount_type: 'percentage',
  discount_value: '',
  min_order_value: '0',
  max_uses: 0,
  is_active: true,
  valid_from: '',
  valid_until: '',
}

const inputCls = 'border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none'
const labelCls = 'block text-xs font-semibold text-on-surface-variant uppercase tracking-widest mb-1.5'

function isExpired(c: Coupon) {
  if (!c.valid_until) return false
  return new Date(c.valid_until) < new Date()
}

function isLimitReached(c: Coupon) {
  return c.max_uses > 0 && c.used_count >= c.max_uses
}

function couponStatus(c: Coupon): { label: string; color: string } {
  if (!c.is_active) return { label: 'موقف', color: 'gray' }
  if (isExpired(c)) return { label: 'منتهي', color: 'red' }
  if (isLimitReached(c)) return { label: 'مستنفد', color: 'orange' }
  return { label: 'نشط', color: 'green' }
}

const STATUS_COLORS: Record<string, string> = {
  green: 'bg-green-50 text-green-700 border-green-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  gray: 'bg-gray-50 text-gray-600 border-gray-200',
}

export default function AdminPromotionsPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Coupon | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () =>
      api.get('/admin/coupons/', { headers }).then((r) => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const coupons: Coupon[] = data || []

  // ── Mutations ────────────────────────────────────────────────────────────────
  const save = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        discount_value: form.discount_value,
        min_order_value: form.min_order_value || '0',
        max_uses: Number(form.max_uses),
        valid_from: form.valid_from || undefined,
        valid_until: form.valid_until || null,
      }
      return editing
        ? api.patch(`/admin/coupons/${editing.id}/`, payload, { headers })
        : api.post('/admin/coupons/', payload, { headers })
    },
    onSuccess: () => {
      toast.success(editing ? t('تم التعديل', 'Updated') : t('تم الإضافة', 'Added'))
      qc.invalidateQueries({ queryKey: ['admin-coupons'] })
      setOpen(false)
    },
    onError: (err: { response?: { data?: Record<string, unknown> } }) => {
      const msgs = err?.response?.data
        ? Object.entries(err.response.data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
        : t('حدث خطأ', 'Error')
      toast.error(msgs)
    },
  })

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      api.patch(`/admin/coupons/${id}/`, { is_active }, { headers }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-coupons'] }),
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/coupons/${id}/`, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحذف', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['admin-coupons'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // ── Actions ──────────────────────────────────────────────────────────────────
  function openNew() {
    setEditing(null)
    setForm({ ...EMPTY_FORM })
    setOpen(true)
  }

  function openEdit(c: Coupon) {
    setEditing(c)
    setForm({
      code: c.code,
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_value: c.min_order_value,
      max_uses: c.max_uses,
      is_active: c.is_active,
      valid_from: c.valid_from ? c.valid_from.slice(0, 10) : '',
      valid_until: c.valid_until ? c.valid_until.slice(0, 10) : '',
    })
    setOpen(true)
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).then(() => {
      toast.success(t(`تم نسخ الكود: ${code}`, `Copied: ${code}`))
    })
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">{t('كوبونات الخصم', 'Discount Coupons')}</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            {coupons.length} {t('كوبون', 'coupons')} ·{' '}
            {coupons.filter(c => c.is_active && !isExpired(c) && !isLimitReached(c)).length} {t('نشط', 'active')}
          </p>
        </div>
        <Button variant="primary" onClick={openNew}>
          <svg className="w-4 h-4 me-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('كوبون جديد', 'New Coupon')}
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-low">
                <tr>
                  {[
                    t('الكود', 'Code'),
                    t('الخصم', 'Discount'),
                    t('الحد الأدنى', 'Min Order'),
                    t('الاستخدام', 'Usage'),
                    t('الحالة', 'Status'),
                    t('ينتهي', 'Expires'),
                    '',
                  ].map((h, i) => (
                    <th key={i} className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const { label, color } = couponStatus(c)
                  const usagePct = c.max_uses > 0 ? Math.round((c.used_count / c.max_uses) * 100) : null
                  return (
                    <tr key={c.id} className={`border-b border-outline-variant/50 hover:bg-surface-low transition-colors ${!c.is_active ? 'opacity-60' : ''}`}>
                      {/* Code + copy */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-on-surface tracking-widest bg-surface-low border border-outline-variant px-2.5 py-1 rounded-lg text-sm">
                            {c.code}
                          </span>
                          <button
                            onClick={() => copyCode(c.code)}
                            title={t('نسخ الكود', 'Copy code')}
                            className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          </button>
                        </div>
                      </td>

                      {/* Discount value */}
                      <td className="px-5 py-3">
                        <span className="font-bold text-primary text-base">
                          {c.discount_type === 'percentage'
                            ? `${parseFloat(c.discount_value)}%`
                            : formatPrice(parseFloat(c.discount_value), lang)}
                        </span>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {c.discount_type === 'percentage' ? t('نسبة مئوية', 'Percentage') : t('مبلغ ثابت', 'Fixed')}
                        </p>
                      </td>

                      {/* Min order */}
                      <td className="px-5 py-3 text-on-surface-variant">
                        {parseFloat(c.min_order_value) > 0
                          ? formatPrice(parseFloat(c.min_order_value), lang)
                          : <span className="text-on-surface-variant/40">—</span>}
                      </td>

                      {/* Usage with progress */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-on-surface-variant">
                            {c.used_count}
                            <span className="text-on-surface-variant/50"> / {c.max_uses === 0 ? '∞' : c.max_uses}</span>
                          </span>
                          {usagePct !== null && (
                            <div className="w-16 h-1.5 bg-surface-low rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${usagePct >= 100 ? 'bg-red-500' : usagePct >= 80 ? 'bg-amber-500' : 'bg-green-500'}`}
                                style={{ width: `${Math.min(100, usagePct)}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Status + toggle */}
                      <td className="px-5 py-3">
                        <button
                          onClick={() => toggleActive.mutate({ id: c.id, is_active: !c.is_active })}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors hover:opacity-80 ${STATUS_COLORS[color]}`}
                          title={t('انقر للتبديل', 'Click to toggle')}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full me-1.5 ${color === 'green' ? 'bg-green-500' : color === 'red' ? 'bg-red-500' : color === 'orange' ? 'bg-orange-500' : 'bg-gray-400'}`} />
                          {label}
                        </button>
                      </td>

                      {/* Expiry */}
                      <td className="px-5 py-3">
                        {c.valid_until ? (
                          <span className={isExpired(c) ? 'text-red-500 line-through' : 'text-on-surface-variant'}>
                            {new Date(c.valid_until).toLocaleDateString('ar-EG')}
                          </span>
                        ) : (
                          <span className="text-on-surface-variant/40">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => openEdit(c)}
                            className="w-8 h-8 rounded hover:bg-surface-low flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors border border-transparent hover:border-outline-variant"
                            title={t('تعديل', 'Edit')}
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => { if (confirm(t('تأكيد حذف الكوبون؟', 'Delete this coupon?'))) del.mutate(c.id) }}
                            className="w-8 h-8 rounded hover:bg-red-50 flex items-center justify-center text-on-surface-variant hover:text-red-500 transition-colors border border-transparent hover:border-red-200"
                            title={t('حذف', 'Delete')}
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {coupons.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center">
                      <div className="flex flex-col items-center gap-3 text-on-surface-variant">
                        <svg className="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        <p className="font-medium">{t('لا توجد كوبونات بعد', 'No coupons yet')}</p>
                        <button onClick={openNew} className="text-primary text-sm hover:underline font-medium">
                          + {t('أضف أول كوبون', 'Add first coupon')}
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal — Create / Edit */}
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        size="md"
        title={editing ? t('تعديل الكوبون', 'Edit Coupon') : t('كوبون جديد', 'New Coupon')}
      >
        <div className="space-y-4">
          {/* Code */}
          <div>
            <label className={labelCls}>{t('كود الخصم', 'Coupon Code')} *</label>
            <div className="flex gap-2">
              <input
                className={inputCls + ' font-mono uppercase tracking-widest font-bold flex-1'}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, '') })}
                placeholder="SAVE30"
                disabled={!!editing}
              />
              {!editing && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, code: Math.random().toString(36).slice(2, 8).toUpperCase() })}
                  className="px-3 py-2 text-xs border border-outline-variant rounded hover:bg-surface-low text-on-surface-variant transition-colors flex-shrink-0"
                  title={t('توليد كود عشوائي', 'Generate random code')}
                >
                  🎲
                </button>
              )}
            </div>
            {editing && <p className="text-xs text-on-surface-variant mt-1">{t('لا يمكن تغيير الكود بعد الإنشاء', 'Code cannot be changed after creation')}</p>}
          </div>

          {/* Discount type + value */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{t('نوع الخصم', 'Discount Type')} *</label>
              <select
                className={inputCls}
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
              >
                <option value="percentage">{t('نسبة مئوية (%)', 'Percentage (%)')}</option>
                <option value="fixed">{t('مبلغ ثابت (ج.م)', 'Fixed Amount (EGP)')}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>
                {form.discount_type === 'percentage'
                  ? t('النسبة (%)', 'Percentage (%)')
                  : t('المبلغ (ج.م)', 'Amount (EGP)')} *
              </label>
              <input
                type="number" min="0" max={form.discount_type === 'percentage' ? 100 : undefined}
                step={form.discount_type === 'percentage' ? 1 : 0.5}
                className={inputCls}
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                placeholder={form.discount_type === 'percentage' ? '30' : '50'}
              />
            </div>
          </div>

          {/* Min order + max uses */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{t('الحد الأدنى للطلب (ج.م)', 'Min Order (EGP)')}</label>
              <input
                type="number" min="0" step="1"
                className={inputCls}
                value={form.min_order_value}
                onChange={(e) => setForm({ ...form, min_order_value: e.target.value })}
                placeholder="0"
              />
              <p className="text-xs text-on-surface-variant mt-1">{t('0 = بدون حد أدنى', '0 = no minimum')}</p>
            </div>
            <div>
              <label className={labelCls}>{t('أقصى عدد استخدام', 'Max Uses')}</label>
              <input
                type="number" min="0" step="1"
                className={inputCls}
                value={String(form.max_uses)}
                onChange={(e) => setForm({ ...form, max_uses: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
              <p className="text-xs text-on-surface-variant mt-1">{t('0 = غير محدود', '0 = unlimited')}</p>
            </div>
          </div>

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{t('صالح من', 'Valid From')}</label>
              <input
                type="date" className={inputCls}
                value={form.valid_from}
                onChange={(e) => setForm({ ...form, valid_from: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>{t('ينتهي في', 'Valid Until')}</label>
              <input
                type="date" className={inputCls}
                value={form.valid_until}
                onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
              />
            </div>
          </div>

          {/* Active toggle */}
          <button
            type="button"
            onClick={() => setForm({ ...form, is_active: !form.is_active })}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-colors ${
              form.is_active ? 'border-green-400 bg-green-50' : 'border-outline-variant bg-surface-low'
            }`}
          >
            <span className={`text-sm font-semibold ${form.is_active ? 'text-green-700' : 'text-on-surface-variant'}`}>
              {form.is_active ? t('✓ مفعّل', '✓ Active') : t('○ موقف', '○ Paused')}
            </span>
            <div className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${form.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
              <div
                className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
                style={{ insetInlineStart: form.is_active ? '22px' : '2px' }}
              />
            </div>
          </button>

          <Button
            variant="primary"
            fullWidth
            onClick={() => save.mutate()}
            loading={save.isPending}
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          >
            {editing ? t('حفظ التعديلات', 'Save Changes') : t('إضافة الكوبون', 'Add Coupon')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
