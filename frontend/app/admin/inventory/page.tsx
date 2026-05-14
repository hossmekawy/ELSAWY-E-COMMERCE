'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import toast from 'react-hot-toast'

export default function AdminInventoryPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ product: '', movement_type: 'in', quantity: 0, reference_note: '' })

  const { data: movements, isLoading } = useQuery({
    queryKey: ['admin-inventory', page],
    queryFn: () => api.get('/admin/inventory/', { headers, params: { page } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { data: products } = useQuery({
    queryKey: ['products-select'],
    queryFn: () => api.get('/admin/products/', { headers, params: { page_size: 100 } }).then((r) => r.data?.results || []),
    enabled: !!accessToken,
  })

  const adjust = useMutation({
    mutationFn: () => api.post('/admin/inventory/adjust/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم التعديل', 'Adjusted'))
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
      setOpen(false)
      setForm({ product: '', movement_type: 'in', quantity: 0, reference_note: '' })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const items = movements?.results || []
  const totalPages = movements ? Math.ceil(movements.count / 20) : 1

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('المخزون', 'Inventory')}</h1>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          + {t('تعديل مخزون', 'Adjust Stock')}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('المنتج', 'Product')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('نوع الحركة', 'Type')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الكمية', 'Qty')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('ملاحظة', 'Note')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('التاريخ', 'Date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((m: { id: number; product_name: string; movement_type: string; quantity: number; reference_note: string; created_at: string }) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-900">{m.product_name}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        m.movement_type === 'in' ? 'bg-green-100 text-green-700' :
                        m.movement_type === 'out' ? 'bg-red-100 text-red-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {m.movement_type}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-bold">{m.quantity}</td>
                    <td className="px-5 py-3 text-gray-500">{m.reference_note || '—'}</td>
                    <td className="px-5 py-3 text-gray-500">{new Date(m.created_at).toLocaleDateString('ar-EG')}</td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-gray-400">{t('لا توجد حركات', 'No movements')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}

      <Modal isOpen={open} onClose={() => setOpen(false)} title={t('تعديل مخزون', 'Adjust Stock')}>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('المنتج', 'Product')}</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })}>
              <option value="">{t('اختر منتج', 'Select product')}</option>
              {(products || []).map((p: { id: number; name_ar: string }) => (
                <option key={p.id} value={p.id}>{p.name_ar}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('نوع الحركة', 'Movement Type')}</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={form.movement_type} onChange={(e) => setForm({ ...form, movement_type: e.target.value })}>
              <option value="in">{t('وارد', 'In')}</option>
              <option value="out">{t('صادر', 'Out')}</option>
              <option value="adjustment">{t('تعديل', 'Adjustment')}</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('الكمية', 'Quantity')}</label>
            <input type="number" min="1" value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('ملاحظة', 'Note')}</label>
            <input type="text" value={form.reference_note} onChange={(e) => setForm({ ...form, reference_note: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <Button variant="primary" fullWidth onClick={() => adjust.mutate()} loading={adjust.isPending}>
            {t('تأكيد', 'Confirm')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
