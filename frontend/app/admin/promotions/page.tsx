'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Badge from '@/components/shared/Badge'
import Modal from '@/components/shared/Modal'
import Input from '@/components/shared/Input'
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
  valid_until: string
}

export default function AdminPromotionsPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    code: '', discount_type: 'percentage', discount_value: '', min_order_value: '0',
    max_uses: 100, is_active: true, valid_from: '', valid_until: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => api.get('/admin/coupons/', { headers }).then((r) => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => api.post('/admin/coupons/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم الإضافة', 'Added'))
      qc.invalidateQueries({ queryKey: ['admin-coupons'] })
      setOpen(false)
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/coupons/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-coupons'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('كوبونات الخصم', 'Coupons')}</h1>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          + {t('كوبون جديد', 'New Coupon')}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الكود', 'Code')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الخصم', 'Discount')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحد الأدنى', 'Min Order')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الاستخدام', 'Usage')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحالة', 'Status')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('ينتهي', 'Expires')}</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(data || []).map((c: Coupon) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-mono font-bold text-gray-900">{c.code}</td>
                  <td className="px-5 py-3 font-bold text-primary">
                    {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatPrice(parseFloat(c.discount_value), lang)}
                  </td>
                  <td className="px-5 py-3 text-gray-600">{formatPrice(parseFloat(c.min_order_value), lang)}</td>
                  <td className="px-5 py-3 text-gray-600">{c.used_count} / {c.max_uses}</td>
                  <td className="px-5 py-3"><Badge variant={c.is_active ? 'success' : 'gray'} size="sm">{c.is_active ? t('نشط', 'Active') : t('موقف', 'Paused')}</Badge></td>
                  <td className="px-5 py-3 text-gray-500">{c.valid_until ? new Date(c.valid_until).toLocaleDateString('ar-EG') : '—'}</td>
                  <td className="px-5 py-3">
                    <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm?'))) del.mutate(c.id) }} className="text-red-500 text-sm hover:underline">{t('حذف', 'Delete')}</button>
                  </td>
                </tr>
              ))}
              {!(data || []).length && (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-400">{t('لا توجد كوبونات', 'No coupons')}</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={t('كوبون جديد', 'New Coupon')}>
        <div className="space-y-4">
          <Input label={t('الكود', 'Code')} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('نوع الخصم', 'Discount Type')}</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
              <option value="percentage">{t('نسبة مئوية', 'Percentage')}</option>
              <option value="fixed">{t('مبلغ ثابت', 'Fixed Amount')}</option>
            </select>
          </div>
          <Input label={t('قيمة الخصم', 'Discount Value')} type="number" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} />
          <Input label={t('الحد الأدنى للطلب', 'Min Order')} type="number" value={form.min_order_value} onChange={(e) => setForm({ ...form, min_order_value: e.target.value })} />
          <Input label={t('أقصى عدد استخدام', 'Max Uses')} type="number" value={String(form.max_uses)} onChange={(e) => setForm({ ...form, max_uses: parseInt(e.target.value) })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('تاريخ البداية', 'Valid From')} type="date" value={form.valid_from} onChange={(e) => setForm({ ...form, valid_from: e.target.value })} />
            <Input label={t('تاريخ الانتهاء', 'Valid Until')} type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} />
          </div>
          <Button variant="primary" fullWidth onClick={() => save.mutate()} loading={save.isPending}>
            {t('إضافة الكوبون', 'Add Coupon')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
