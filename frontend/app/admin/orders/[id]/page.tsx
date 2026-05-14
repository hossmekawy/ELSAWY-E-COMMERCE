'use client'
import { use, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import Button from '@/components/shared/Button'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

interface Props { params: Promise<{ id: string }> }

const STATUS_OPTIONS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrderDetailPage({ params }: Props) {
  const { id } = use(params)
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [newStatus, setNewStatus] = useState('')

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => api.get(`/admin/orders/${id}/`, { headers }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { mutate: updateStatus, isPending } = useMutation({
    mutationFn: (status: string) => api.patch(`/admin/orders/${id}/status/`, { status }, { headers }),
    onSuccess: () => {
      toast.success(t('تم تحديث الحالة', 'Status updated'))
      qc.invalidateQueries({ queryKey: ['admin-order', id] })
    },
    onError: () => toast.error(t('حدث خطأ', 'An error occurred')),
  })

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!order) return <div className="text-center py-16 text-gray-400">{t('الطلب غير موجود', 'Order not found')}</div>

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('طلب', 'Order')} #{order.id}</h1>
          <p className="text-gray-500 text-sm">{new Date(order.created_at).toLocaleString('ar-EG')}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Shipping info */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4">{t('بيانات الشحن', 'Shipping Details')}</h2>
            <div className="space-y-1.5 text-sm text-gray-600">
              <p><strong className="text-gray-900">{order.full_name}</strong></p>
              <p>{order.phone}</p>
              <p>{order.address}، {order.city}، {order.governorate}</p>
              {order.notes && <p className="italic text-gray-500">{order.notes}</p>}
            </div>
          </div>

          {/* Order items */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4">{t('عناصر الطلب', 'Order Items')}</h2>
            <div className="space-y-3">
              {order.items?.map((item: { id: number; product_name: string; quantity: number; unit_price: string; total_price: string }) => (
                <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{item.product_name}</p>
                    <p className="text-sm text-gray-500">{formatPrice(parseFloat(item.unit_price), lang)} × {item.quantity}</p>
                  </div>
                  <p className="font-bold text-gray-900">{formatPrice(parseFloat(item.total_price), lang)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Summary + status */}
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4">{t('ملخص المبلغ', 'Amount Summary')}</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                <span>{formatPrice(parseFloat(order.subtotal), lang)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{t('الشحن', 'Shipping')}</span>
                <span>{formatPrice(parseFloat(order.shipping_fee), lang)}</span>
              </div>
              {parseFloat(order.discount_amount) > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>{t('الخصم', 'Discount')}</span>
                  <span>-{formatPrice(parseFloat(order.discount_amount), lang)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base pt-2 border-t">
                <span>{t('الإجمالي', 'Total')}</span>
                <span className="text-primary">{formatPrice(parseFloat(order.total), lang)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4">{t('تحديث الحالة', 'Update Status')}</h2>
            <select
              value={newStatus || order.status}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{t(s, s)}</option>
              ))}
            </select>
            <Button
              variant="primary"
              fullWidth
              loading={isPending}
              onClick={() => updateStatus(newStatus || order.status)}
            >
              {t('حفظ', 'Save')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
