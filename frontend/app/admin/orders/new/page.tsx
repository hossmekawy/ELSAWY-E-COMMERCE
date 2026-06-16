'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import ProductPickerModal, { PickerProduct } from '@/components/admin/ProductPickerModal'
import toast from 'react-hot-toast'
import Link from 'next/link'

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
  product: number
  product_name: string
  product_image: string
  product_stock: number
  quantity: number
  unit_price: string
}

const inputCls = 'w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white'
const labelCls = 'block text-xs font-medium text-on-surface-variant mb-1'

export default function AdminNewOrderPage() {
  const router = useRouter()
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [addItemModal, setAddItemModal] = useState(false)
  const [localItems, setLocalItems] = useState<LocalItem[]>([])

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    country: 'Egypt',
    address: '',
    city: '',
    governorate: '',
    payment_method: 'cash_on_delivery',
    status: 'pending',
    shipping_fee: '0',
    discount_amount: '0',
    notes: '',
  })

  // Live total calculation
  const calcSubtotal = localItems.reduce(
    (sum, item) => sum + parseFloat(item.unit_price || '0') * item.quantity,
    0
  )
  const calcTotal =
    calcSubtotal +
    parseFloat(form.shipping_fee || '0') -
    parseFloat(form.discount_amount || '0')

  interface ApiError { response?: { data?: { detail?: string } } }

  const { mutate: createOrder, isPending } = useMutation({
    mutationFn: (payload: object) =>
      api.post('/admin/orders/', payload, { headers }),
    onSuccess: () => {
      toast.success(t('تم إنشاء الطلب بنجاح', 'Order created successfully'))
      router.push('/admin/orders')
    },
    onError: (err: ApiError) =>
      toast.error(err?.response?.data?.detail || t('حدث خطأ أثناء الإنشاء', 'Creation failed')),
  })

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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (localItems.length === 0) {
      toast.error(t('يجب إضافة منتج واحد على الأقل', 'Add at least one product'))
      return
    }
    if (!form.full_name || !form.phone || !form.address || !form.city || !form.governorate) {
      toast.error(t('يرجى ملء جميع الحقول المطلوبة', 'Please fill all required fields'))
      return
    }
    createOrder({
      ...form,
      items: localItems.map((item) => ({
        product_id: item.product,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    })
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="max-w-5xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin/orders" className="text-on-surface-variant hover:text-on-surface transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-xl font-bold text-on-surface">{t('إنشاء طلب جديد', 'New Order')}</h1>
          </div>
          <Button type="submit" variant="primary" loading={isPending}>
            <svg className="w-4 h-4 me-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {t('إنشاء الطلب', 'Create Order')}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Customer + Items */}
          <div className="lg:col-span-2 space-y-5">
            {/* Customer Info */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('بيانات العميل', 'Customer Info')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    {t('الاسم الكامل', 'Full Name')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    className={inputCls}
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    {t('الهاتف', 'Phone')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    className={inputCls}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>{t('البريد الإلكتروني', 'Email')}</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    {t('العنوان', 'Address')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    className={inputCls}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    {t('المدينة', 'City')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    className={inputCls}
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    {t('المحافظة', 'Governorate')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    className={inputCls}
                    value={form.governorate}
                    onChange={(e) => setForm({ ...form, governorate: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t('الدولة', 'Country')}</label>
                  <input
                    className={inputCls}
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-on-surface">
                  {t('عناصر الطلب', 'Order Items')}
                  {localItems.length > 0 && (
                    <span className="ms-2 text-sm font-normal text-on-surface-variant">
                      ({localItems.length} {t('منتج', 'items')})
                    </span>
                  )}
                </h2>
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
              </div>

              {localItems.length === 0 ? (
                <div className="text-center py-10 text-on-surface-variant">
                  <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <p className="text-sm">{t('لا توجد منتجات — اضغط "إضافة منتج"', 'No items — click "Add Product"')}</p>
                </div>
              ) : (
                <div className="space-y-2">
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
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Summary */}
          <div className="space-y-5">
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('ملخص الطلب', 'Order Summary')}</h2>
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>{t('حالة الطلب', 'Order Status')}</label>
                  <select
                    className={inputCls}
                    value={form.status}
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
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                  >
                    {PAYMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t('رسوم الشحن', 'Shipping Fee')}</label>
                  <input
                    type="number" min="0" step="0.01"
                    className={inputCls}
                    value={form.shipping_fee}
                    onChange={(e) => setForm({ ...form, shipping_fee: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t('الخصم', 'Discount')}</label>
                  <input
                    type="number" min="0" step="0.01"
                    className={inputCls}
                    value={form.discount_amount}
                    onChange={(e) => setForm({ ...form, discount_amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t('ملاحظات', 'Notes')}</label>
                  <textarea
                    rows={3}
                    className={inputCls + ' resize-none'}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>

                {/* Totals */}
                <div className="border-t border-outline-variant pt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-on-surface-variant">
                    <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                    <span>{formatPrice(calcSubtotal, lang)}</span>
                  </div>
                  <div className="flex justify-between text-on-surface-variant">
                    <span>{t('الشحن', 'Shipping')}</span>
                    <span>{formatPrice(parseFloat(form.shipping_fee || '0'), lang)}</span>
                  </div>
                  {parseFloat(form.discount_amount || '0') > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>{t('الخصم', 'Discount')}</span>
                      <span>-{formatPrice(parseFloat(form.discount_amount), lang)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base pt-2 border-t border-outline-variant">
                    <span className="text-on-surface">{t('الإجمالي', 'Total')}</span>
                    <span className="text-primary">{formatPrice(calcTotal, lang)}</span>
                  </div>
                </div>

                <Button type="submit" variant="primary" fullWidth loading={isPending}>
                  {t('إنشاء الطلب', 'Create Order')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </form>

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
