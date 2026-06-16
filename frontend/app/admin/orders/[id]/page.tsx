'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import Button from '@/components/shared/Button'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import ProductPickerModal, { PickerProduct } from '@/components/admin/ProductPickerModal'
import toast from 'react-hot-toast'

// Quick-status transitions map
const STATUS_NEXT: Record<string, { value: string; label: string; color: string }[]> = {
  pending: [
    { value: 'confirmed', label: 'تأكيد ✓', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
    { value: 'cancelled', label: 'إلغاء ✗', color: 'bg-red-100 text-red-700 hover:bg-red-200' },
  ],
  confirmed: [
    { value: 'processing', label: 'معالجة ⚙', color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
    { value: 'cancelled', label: 'إلغاء ✗', color: 'bg-red-100 text-red-700 hover:bg-red-200' },
  ],
  processing: [
    { value: 'shipped', label: 'شحن 🚚', color: 'bg-cyan-100 text-cyan-700 hover:bg-cyan-200' },
    { value: 'cancelled', label: 'إلغاء ✗', color: 'bg-red-100 text-red-700 hover:bg-red-200' },
  ],
  shipped: [
    { value: 'delivered', label: 'تسليم ✅', color: 'bg-green-100 text-green-700 hover:bg-green-200' },
  ],
  delivered: [],
  cancelled: [
    { value: 'pending', label: 'إعادة تفعيل ↺', color: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' },
  ],
}

interface Props { params: { id: string } }

const STATUS_OPTIONS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
const STATUS_LABELS: Record<string, string> = {
  pending: 'في الانتظار',
  confirmed: 'مؤكد',
  processing: 'قيد المعالجة',
  shipped: 'تم الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
}
const PAYMENT_OPTIONS = [
  { value: 'cash_on_delivery', label: 'الدفع عند الاستلام' },
  { value: 'instapay', label: 'InstaPay' },
  { value: 'vodafone_cash', label: 'فودافون كاش' },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'other', label: 'أخرى' },
]

interface LocalItem {
  id?: number
  product: number
  product_name: string
  product_image: string
  product_stock: number
  quantity: number
  unit_price: string
}

interface AdminOrder {
  id: number
  status: string
  payment_method: string
  payment_method_display: string
  full_name: string
  phone: string
  email: string
  country: string
  address: string
  city: string
  governorate: string
  shipping_fee: string
  subtotal: string
  discount_amount: string
  total: string
  coupon: number | null
  coupon_code: string | null
  notes: string
  items: {
    id: number; product: number; product_name: string; product_name_en: string
    product_image: string; product_stock: number; quantity: number
    unit_price: string; total_price: string
  }[]
  created_at: string
  updated_at: string
}

const inputCls = 'w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white'
const labelCls = 'block text-xs font-medium text-on-surface-variant mb-1'

export default function AdminOrderDetailPage({ params }: Props) {
  const { id } = params
  const router = useRouter()
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [editMode, setEditMode] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [addItemModal, setAddItemModal] = useState(false)
  const [form, setForm] = useState<Partial<AdminOrder>>({})
  const [localItems, setLocalItems] = useState<LocalItem[]>([])

  // Invoice download state
  const [invoiceLoadingAr, setInvoiceLoadingAr] = useState(false)
  const [invoiceLoadingEn, setInvoiceLoadingEn] = useState(false)

  // Notify state
  const [notifyLoadingWa, setNotifyLoadingWa] = useState(false)
  const [notifyLoadingEmail, setNotifyLoadingEmail] = useState(false)
  const [notifyLoadingTg, setNotifyLoadingTg] = useState(false)

  // Quick status state
  const [quickStatusLoading, setQuickStatusLoading] = useState<string | null>(null)

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => api.get(`/admin/orders/${id}/`, { headers }).then((r) => r.data as AdminOrder),
    enabled: !!accessToken,
  })

  // Initialize edit form from order data
  function enterEditMode() {
    if (!order) return
    setForm({
      full_name: order.full_name,
      phone: order.phone,
      email: order.email,
      country: order.country,
      address: order.address,
      city: order.city,
      governorate: order.governorate,
      payment_method: order.payment_method,
      shipping_fee: order.shipping_fee,
      discount_amount: order.discount_amount,
      status: order.status,
      notes: order.notes,
    })
    setLocalItems(
      order.items.map((item) => ({
        id: item.id,
        product: item.product,
        product_name: item.product_name,
        product_image: item.product_image,
        product_stock: item.product_stock,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }))
    )
    setEditMode(true)
  }

  function cancelEdit() {
    setEditMode(false)
    setForm({})
    setLocalItems([])
  }

  // Live total calculation in edit mode
  const calcSubtotal = localItems.reduce(
    (sum, item) => sum + parseFloat(item.unit_price || '0') * item.quantity,
    0
  )
  const calcTotal =
    calcSubtotal +
    parseFloat(String(form.shipping_fee || 0)) -
    parseFloat(String(form.discount_amount || 0))

  // ─── Mutations ──────────────────────────────────────────────────────────────
  interface ApiError { response?: { data?: { detail?: string } } }

  const { mutate: updateOrder, isPending: isSaving } = useMutation({
    mutationFn: (payload: object) =>
      api.patch(`/admin/orders/${id}/`, payload, { headers }),
    onSuccess: () => {
      toast.success(t('تم حفظ التغييرات', 'Changes saved'))
      setEditMode(false)
      qc.invalidateQueries({ queryKey: ['admin-order', id] })
      qc.invalidateQueries({ queryKey: ['admin-orders'] })
    },
    onError: (err: ApiError) =>
      toast.error(err?.response?.data?.detail || t('حدث خطأ أثناء الحفظ', 'Save failed')),
  })

  const { mutate: deleteOrder, isPending: isDeleting } = useMutation({
    mutationFn: () => api.delete(`/admin/orders/${id}/`, { headers }),
    onSuccess: () => {
      toast.success(t('تم حذف الطلب', 'Order deleted'))
      qc.invalidateQueries({ queryKey: ['admin-orders'] })
      router.push('/admin/orders')
    },
    onError: (err: ApiError) =>
      toast.error(err?.response?.data?.detail || t('فشل الحذف', 'Delete failed')),
  })

  // ── Invoice download ──────────────────────────────────────────────────────
  async function downloadInvoice(lang: 'ar' | 'en') {
    const setLoading = lang === 'ar' ? setInvoiceLoadingAr : setInvoiceLoadingEn
    setLoading(true)
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'}/admin/orders/${id}/invoice/?lang=${lang}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
      if (!response.ok) throw new Error('فشل تحميل الفاتورة')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const safeName = (order?.full_name || 'customer').replace(/\s+/g, '_').replace(/[^\w؀-ۿ]/g, '_')
      a.download = `${safeName}_${id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error(t('فشل تحميل الفاتورة', 'Invoice download failed'))
    } finally {
      setLoading(false)
    }
  }

  // ── Notify ────────────────────────────────────────────────────────────────
  async function sendNotification(channel: 'whatsapp' | 'email' | 'telegram') {
    const setters: Record<string, (v: boolean) => void> = {
      whatsapp: setNotifyLoadingWa,
      email: setNotifyLoadingEmail,
      telegram: setNotifyLoadingTg,
    }
    setters[channel](true)
    try {
      const res = await api.post(
        `/admin/orders/${id}/notify/`,
        { channel, lang: 'ar' },
        { headers }
      )
      const data = res.data
      if (channel === 'whatsapp') {
        if (data.sent) {
          toast.success(t('تم إرسال الواتساب بنجاح', 'WhatsApp sent successfully'))
        } else if (data.url) {
          window.open(data.url, '_blank')
        }
      } else if (channel === 'telegram') {
        if (data.url) window.open(data.url, '_blank')
      } else if (channel === 'email') {
        if (data.sent) {
          toast.success(t('تم إرسال البريد الإلكتروني', 'Email sent successfully'))
        } else {
          toast.error(
            data.reason === 'no_email'
              ? t('لا يوجد بريد إلكتروني للعميل', 'Customer has no email')
              : t('فشل إرسال البريد', 'Email send failed')
          )
        }
      }
    } catch {
      toast.error(t('فشل إرسال الإشعار', 'Notification failed'))
    } finally {
      setters[channel](false)
    }
  }

  // ── Quick status change ───────────────────────────────────────────────────
  async function quickChangeStatus(newStatus: string) {
    setQuickStatusLoading(newStatus)
    try {
      await api.patch(`/admin/orders/${id}/`, { status: newStatus }, { headers })
      toast.success(t('تم تحديث الحالة', 'Status updated'))
      qc.invalidateQueries({ queryKey: ['admin-order', id] })
      qc.invalidateQueries({ queryKey: ['admin-orders'] })
    } catch {
      toast.error(t('فشل تحديث الحالة', 'Status update failed'))
    } finally {
      setQuickStatusLoading(null)
    }
  }

  function handleSave() {
    updateOrder({
      full_name: form.full_name,
      phone: form.phone,
      email: form.email,
      country: form.country,
      address: form.address,
      city: form.city,
      governorate: form.governorate,
      payment_method: form.payment_method,
      shipping_fee: form.shipping_fee,
      discount_amount: form.discount_amount,
      status: form.status,
      notes: form.notes,
      items: localItems
        .filter((item) => item.product != null)
        .map((item) => ({
          id: item.id,
          product_id: item.product,
          quantity: item.quantity,
          unit_price: item.unit_price,
        })),
    })
  }

  function handleAddProduct(product: PickerProduct) {
    const existing = localItems.find((i) => i.product === product.id)
    if (existing) {
      setLocalItems((prev) =>
        prev.map((i) => i.product === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      )
    } else {
      setLocalItems((prev) => [
        ...prev,
        {
          product: product.id,
          product_name: product.name_ar,
          product_image: product.main_image,
          product_stock: product.stock,
          quantity: 1,
          unit_price: product.effective_price,
        },
      ])
    }
  }

  function updateItemQty(idx: number, qty: number) {
    if (qty < 1) return
    setLocalItems((prev) => prev.map((item, i) => i === idx ? { ...item, quantity: qty } : item))
  }

  function removeItem(idx: number) {
    setLocalItems((prev) => prev.filter((_, i) => i !== idx))
  }

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!order) return <div className="text-center py-16 text-on-surface-variant">{t('الطلب غير موجود', 'Order not found')}</div>

  return (
    <>
      <div className="max-w-5xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-on-surface">{t('طلب', 'Order')} #{order.id}</h1>
            <p className="text-on-surface-variant text-sm mt-0.5">
              {new Date(order.created_at).toLocaleString('ar-EG')}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!editMode ? (
              <>
                <OrderStatusBadge status={order.status} />
                <Button variant="outline" size="sm" onClick={enterEditMode}>
                  <svg className="w-4 h-4 me-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  {t('تعديل', 'Edit')}
                </Button>
                {deleteConfirm ? (
                  <div className="flex items-center gap-2">
                    <Button variant="danger" size="sm" loading={isDeleting} onClick={() => deleteOrder()}>
                      {t('تأكيد الحذف', 'Confirm Delete')}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(false)}>
                      {t('إلغاء', 'Cancel')}
                    </Button>
                  </div>
                ) : (
                  <Button variant="danger" size="sm" onClick={() => setDeleteConfirm(true)}>
                    <svg className="w-4 h-4 me-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    {t('حذف', 'Delete')}
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button variant="primary" size="sm" loading={isSaving} onClick={handleSave}>
                  <svg className="w-4 h-4 me-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t('حفظ التغييرات', 'Save Changes')}
                </Button>
                <Button variant="ghost" size="sm" onClick={cancelEdit}>
                  {t('إلغاء', 'Cancel')}
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-5">
            {/* Customer info */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('بيانات العميل', 'Customer Info')}</h2>
              {editMode ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>{t('الاسم الكامل', 'Full Name')}</label>
                    <input className={inputCls} value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('الهاتف', 'Phone')}</label>
                    <input className={inputCls} value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>{t('البريد الإلكتروني', 'Email')}</label>
                    <input className={inputCls} type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>{t('العنوان', 'Address')}</label>
                    <input className={inputCls} value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('المدينة', 'City')}</label>
                    <input className={inputCls} value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('المحافظة', 'Governorate')}</label>
                    <input className={inputCls} value={form.governorate || ''} onChange={(e) => setForm({ ...form, governorate: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('الدولة', 'Country')}</label>
                    <input className={inputCls} value={form.country || ''} onChange={(e) => setForm({ ...form, country: e.target.value })} />
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-sm text-on-surface-variant">
                  <p><strong className="text-on-surface">{order.full_name}</strong></p>
                  <p>{order.phone}</p>
                  {order.email && <p>{order.email}</p>}
                  <p>{order.address}، {order.city}، {order.governorate}</p>
                  {order.notes && <p className="italic mt-2 text-on-surface-variant/80">{order.notes}</p>}
                </div>
              )}
            </div>

            {/* Order items */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-on-surface">{t('عناصر الطلب', 'Order Items')}</h2>
                {editMode && (
                  <button
                    type="button"
                    onClick={() => setAddItemModal(true)}
                    className="inline-flex items-center gap-1.5 text-sm text-primary font-medium hover:underline"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    {t('إضافة منتج', 'Add Product')}
                  </button>
                )}
              </div>

              {editMode ? (
                <div className="space-y-2">
                  {localItems.length === 0 && (
                    <p className="text-sm text-on-surface-variant text-center py-4">
                      {t('لا توجد منتجات — اضغط "إضافة منتج"', 'No items — click "Add Product"')}
                    </p>
                  )}
                  {localItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 py-2 border-b border-outline-variant/50 last:border-0">
                      {/* Thumbnail */}
                      <div className="w-10 h-10 rounded-lg bg-surface-low overflow-hidden flex-shrink-0 border border-outline-variant">
                        {item.product_image ? (
                          <img src={item.product_image} alt={item.product_name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      {/* Name + price */}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-on-surface text-sm truncate">{item.product_name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {formatPrice(parseFloat(item.unit_price), lang)}
                        </p>
                      </div>
                      {/* Qty control */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, item.quantity - 1)}
                          className="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-low"
                        >−</button>
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, item.quantity + 1)}
                          className="w-7 h-7 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-low"
                        >+</button>
                      </div>
                      {/* Line total */}
                      <p className="font-bold text-on-surface text-sm w-20 text-end">
                        {formatPrice(parseFloat(item.unit_price) * item.quantity, lang)}
                      </p>
                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title={t('حذف', 'Remove')}
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}

                  {/* Subtotal in edit mode */}
                  {localItems.length > 0 && (
                    <div className="flex justify-end pt-2 text-sm font-bold text-on-surface">
                      {t('المجموع الفرعي', 'Subtotal')}: {formatPrice(calcSubtotal, lang)}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex justify-between items-center py-2 border-b border-outline-variant/50 last:border-0">
                      <div className="flex items-center gap-3">
                        {item.product_image && (
                          <img src={item.product_image} alt={item.product_name}
                            className="w-10 h-10 rounded-lg object-cover border border-outline-variant" />
                        )}
                        <div>
                          <p className="font-medium text-on-surface text-sm">{item.product_name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {formatPrice(parseFloat(item.unit_price), lang)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <p className="font-bold text-on-surface">{formatPrice(parseFloat(item.total_price), lang)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-5">
            {/* Amount summary */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('ملخص المبلغ', 'Amount Summary')}</h2>
              {editMode ? (
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>{t('رسوم الشحن', 'Shipping Fee')}</label>
                    <input
                      type="number" min="0" step="0.01"
                      className={inputCls}
                      value={form.shipping_fee || ''}
                      onChange={(e) => setForm({ ...form, shipping_fee: e.target.value as unknown as string })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('الخصم', 'Discount')}</label>
                    <input
                      type="number" min="0" step="0.01"
                      className={inputCls}
                      value={form.discount_amount || ''}
                      onChange={(e) => setForm({ ...form, discount_amount: e.target.value as unknown as string })}
                    />
                  </div>
                  <div className="border-t border-outline-variant pt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between text-on-surface-variant">
                      <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                      <span>{formatPrice(calcSubtotal, lang)}</span>
                    </div>
                    <div className="flex justify-between text-on-surface-variant">
                      <span>{t('الشحن', 'Shipping')}</span>
                      <span>{formatPrice(parseFloat(String(form.shipping_fee || 0)), lang)}</span>
                    </div>
                    {parseFloat(String(form.discount_amount || 0)) > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>{t('الخصم', 'Discount')}</span>
                        <span>-{formatPrice(parseFloat(String(form.discount_amount)), lang)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base pt-2 border-t border-outline-variant">
                      <span className="text-on-surface">{t('الإجمالي', 'Total')}</span>
                      <span className="text-primary">{formatPrice(calcTotal, lang)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-on-surface-variant">
                    <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                    <span>{formatPrice(parseFloat(order.subtotal), lang)}</span>
                  </div>
                  <div className="flex justify-between text-on-surface-variant">
                    <span>{t('الشحن', 'Shipping')}</span>
                    <span>{formatPrice(parseFloat(order.shipping_fee), lang)}</span>
                  </div>
                  {parseFloat(order.discount_amount) > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>{t('الخصم', 'Discount')}</span>
                      <span>-{formatPrice(parseFloat(order.discount_amount), lang)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base pt-2 border-t border-outline-variant">
                    <span className="text-on-surface">{t('الإجمالي', 'Total')}</span>
                    <span className="text-primary">{formatPrice(parseFloat(order.total), lang)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Status & payment */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('الحالة والدفع', 'Status & Payment')}</h2>
              {editMode ? (
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>{t('حالة الطلب', 'Order Status')}</label>
                    <select
                      className={inputCls}
                      value={form.status || ''}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>{t('طريقة الدفع', 'Payment Method')}</label>
                    <select
                      className={inputCls}
                      value={form.payment_method || ''}
                      onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                    >
                      {PAYMENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>{t('ملاحظات', 'Notes')}</label>
                    <textarea
                      rows={3}
                      className={inputCls + ' resize-none'}
                      value={form.notes || ''}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant">{t('الحالة', 'Status')}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  {/* Quick status transitions */}
                  {(STATUS_NEXT[order.status] || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(STATUS_NEXT[order.status] || []).map((next) => (
                        <button
                          key={next.value}
                          onClick={() => quickChangeStatus(next.value)}
                          disabled={quickStatusLoading !== null}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors disabled:opacity-60 ${next.color}`}
                        >
                          {quickStatusLoading === next.value ? (
                            <span className="inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            next.label
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-between text-on-surface-variant pt-1">
                    <span>{t('طريقة الدفع', 'Payment')}</span>
                    <span className="font-medium text-on-surface">{order.payment_method_display}</span>
                  </div>
                  {order.coupon_code && (
                    <div className="flex justify-between text-on-surface-variant">
                      <span>{t('كوبون', 'Coupon')}</span>
                      <span className="font-mono text-green-600">{order.coupon_code}</span>
                    </div>
                  )}
                  {order.notes && (
                    <p className="text-on-surface-variant italic pt-2 border-t border-outline-variant/50">{order.notes}</p>
                  )}
                </div>
              )}
            </div>
            {/* Invoice Download */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">
                {t('تحميل الفاتورة', 'Download Invoice')}
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadInvoice('ar')}
                  disabled={invoiceLoadingAr}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-sm font-medium hover:bg-surface-low disabled:opacity-60 transition-colors"
                >
                  {invoiceLoadingAr ? (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>🇪🇬</span>
                      <span>{t('عربي', 'Arabic')}</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => downloadInvoice('en')}
                  disabled={invoiceLoadingEn}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-sm font-medium hover:bg-surface-low disabled:opacity-60 transition-colors"
                >
                  {invoiceLoadingEn ? (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>🇬🇧</span>
                      <span>English</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Notifications */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">
                {t('إرسال إشعار', 'Send Notification')}
              </h2>
              <div className="space-y-2">
                {/* WhatsApp */}
                <button
                  onClick={() => sendNotification('whatsapp')}
                  disabled={notifyLoadingWa}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-green-50 text-green-700 border border-green-200 text-sm font-medium hover:bg-green-100 disabled:opacity-60 transition-colors"
                >
                  {notifyLoadingWa ? (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                      </svg>
                      WhatsApp
                    </>
                  )}
                </button>

                {/* Email */}
                <button
                  onClick={() => sendNotification('email')}
                  disabled={notifyLoadingEmail}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-sm font-medium hover:bg-blue-100 disabled:opacity-60 transition-colors"
                >
                  {notifyLoadingEmail ? (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      {t('بريد إلكتروني', 'Email')}
                    </>
                  )}
                </button>

                {/* Telegram */}
                <button
                  onClick={() => sendNotification('telegram')}
                  disabled={notifyLoadingTg}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-sm font-medium hover:bg-sky-100 disabled:opacity-60 transition-colors"
                >
                  {notifyLoadingTg ? (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                      </svg>
                      Telegram
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product picker modal */}
      {accessToken && (
        <ProductPickerModal
          isOpen={addItemModal}
          onClose={() => setAddItemModal(false)}
          onSelect={handleAddProduct}
          accessToken={accessToken}
        />
      )}
    </>
  )
}
