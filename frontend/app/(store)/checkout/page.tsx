'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useCart } from '@/lib/hooks/useCart'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'
import Link from 'next/link'

type Step = 'shipping' | 'review' | 'confirmed'

interface ShippingData {
  full_name: string
  phone: string
  address: string
  city: string
  governorate: string
  notes?: string
}

export default function CheckoutPage() {
  const { items, getTotal, clearCart, coupon } = useCart()
  const { user, accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const [step, setStep] = useState<Step>('shipping')
  const [shippingData, setShippingData] = useState<ShippingData | null>(null)
  const [loading, setLoading] = useState(false)
  const [orderId, setOrderId] = useState<number | null>(null)

  const SHIPPING_FEE = 50
  const subtotal = getTotal()
  const total = subtotal + SHIPPING_FEE

  const { register, handleSubmit, formState: { errors } } = useForm<ShippingData>({
    defaultValues: {
      full_name: user ? `${user.first_name} ${user.last_name}`.trim() : '',
      phone: user?.phone || '',
      address: user?.address || '',
    },
  })

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-600 mb-6">{t('يجب تسجيل الدخول لإتمام الشراء', 'Please sign in to checkout')}</p>
        <Link href="/auth/login?next=/checkout">
          <Button variant="primary" size="lg">{t('تسجيل الدخول', 'Sign In')}</Button>
        </Link>
      </div>
    )
  }

  if (items.length === 0 && step !== 'confirmed') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-600 mb-6">{t('السلة فارغة', 'Cart is empty')}</p>
        <Link href="/products">
          <Button variant="primary">{t('تصفح المنتجات', 'Browse Products')}</Button>
        </Link>
      </div>
    )
  }

  const onShippingSubmit = (data: ShippingData) => {
    setShippingData(data)
    setStep('review')
    window.scrollTo(0, 0)
  }

  const placeOrder = async () => {
    if (!shippingData) return
    setLoading(true)
    try {
      const res = await api.post('/orders/place/', {
        ...shippingData,
        shipping_fee: SHIPPING_FEE,
        coupon_code: coupon?.code || '',
      }, { headers: { Authorization: `Bearer ${accessToken}` } })
      setOrderId(res.data.id)
      clearCart()
      setStep('confirmed')
      window.scrollTo(0, 0)
    } catch {
      toast.error(t('حدث خطأ في تأكيد الطلب', 'Order placement failed'))
    } finally {
      setLoading(false)
    }
  }

  // Step indicator
  const steps: { key: Step; label: string }[] = [
    { key: 'shipping', label: t('بيانات الشحن', 'Shipping') },
    { key: 'review', label: t('مراجعة الطلب', 'Review') },
    { key: 'confirmed', label: t('تم الطلب', 'Confirmed') },
  ]
  const currentStepIdx = steps.findIndex((s) => s.key === step)

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-4 mb-10">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
              i <= currentStepIdx ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'
            }`}>{i + 1}</div>
            <span className={`text-sm font-medium hidden sm:block ${i === currentStepIdx ? 'text-primary' : 'text-gray-400'}`}>
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <div className={`w-12 h-0.5 ${i < currentStepIdx ? 'bg-primary' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="lg:col-span-2">
          {step === 'shipping' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-bold mb-6">{t('بيانات الشحن', 'Shipping Details')}</h2>
              <form onSubmit={handleSubmit(onShippingSubmit)} className="space-y-4">
                <Input label={t('الاسم الكامل', 'Full Name')} required error={errors.full_name?.message}
                  {...register('full_name', { required: true })} />
                <Input label={t('رقم الهاتف', 'Phone')} type="tel" required error={errors.phone?.message}
                  {...register('phone', { required: true })} />
                <Input label={t('العنوان', 'Address')} required error={errors.address?.message}
                  {...register('address', { required: true })} />
                <div className="grid grid-cols-2 gap-4">
                  <Input label={t('المدينة', 'City')} required error={errors.city?.message}
                    {...register('city', { required: true })} />
                  <Input label={t('المحافظة', 'Governorate')} required error={errors.governorate?.message}
                    {...register('governorate', { required: true })} />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">{t('ملاحظات', 'Notes')}</label>
                  <textarea rows={3} {...register('notes')}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>
                <Button type="submit" variant="primary" size="lg" fullWidth>
                  {t('متابعة للمراجعة', 'Continue to Review')}
                </Button>
              </form>
            </div>
          )}

          {step === 'review' && shippingData && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <h2 className="text-lg font-bold mb-4">{t('بيانات الشحن', 'Shipping Details')}</h2>
                <div className="text-sm space-y-1 text-gray-600">
                  <p><strong>{shippingData.full_name}</strong></p>
                  <p>{shippingData.phone}</p>
                  <p>{shippingData.address}، {shippingData.city}، {shippingData.governorate}</p>
                  {shippingData.notes && <p className="italic">{shippingData.notes}</p>}
                </div>
                <button onClick={() => setStep('shipping')} className="text-primary text-sm hover:underline mt-3">
                  {t('تعديل', 'Edit')}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <h2 className="text-lg font-bold mb-4">{t('عناصر الطلب', 'Order Items')}</h2>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">
                        {lang === 'ar' ? item.product_detail.name_ar : item.product_detail.name_en}
                        <span className="text-gray-400 ms-2">× {item.quantity}</span>
                      </span>
                      <span className="font-medium">{formatPrice(parseFloat(item.product_detail.effective_price) * item.quantity, lang)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep('shipping')} className="flex-1">
                  {t('رجوع', 'Back')}
                </Button>
                <Button variant="primary" size="lg" onClick={placeOrder} loading={loading} className="flex-1">
                  {t('تأكيد الطلب', 'Place Order')}
                </Button>
              </div>
            </div>
          )}

          {step === 'confirmed' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
              <div className="w-16 h-16 bg-success-light rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('تم استلام طلبك!', 'Order Received!')}</h2>
              <p className="text-gray-500 mb-2">
                {t(`رقم الطلب: #${orderId}`, `Order #${orderId}`)}
              </p>
              <p className="text-gray-500 text-sm mb-8">
                {t('سيتم التواصل معك قريباً لتأكيد الطلب', 'We will contact you shortly to confirm your order')}
              </p>
              <div className="flex gap-3 justify-center">
                <Link href="/account/orders">
                  <Button variant="outline">{t('متابعة الطلبات', 'My Orders')}</Button>
                </Link>
                <Link href="/products">
                  <Button variant="primary">{t('متابعة التسوق', 'Continue Shopping')}</Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Order summary */}
        {step !== 'confirmed' && (
          <div>
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sticky top-20">
              <h3 className="font-bold text-gray-900 mb-4">{t('ملخص الطلب', 'Order Summary')}</h3>
              <div className="space-y-3 text-sm">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-gray-600">
                    <span className="line-clamp-1 flex-1 me-2">
                      {lang === 'ar' ? item.product_detail.name_ar : item.product_detail.name_en}
                    </span>
                    <span>{item.quantity}×</span>
                  </div>
                ))}
                <div className="border-t pt-3 space-y-2">
                  <div className="flex justify-between text-gray-600">
                    <span>{t('الإجمالي الفرعي', 'Subtotal')}</span>
                    <span>{formatPrice(subtotal, lang)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>{t('الشحن', 'Shipping')}</span>
                    <span>{formatPrice(SHIPPING_FEE, lang)}</span>
                  </div>
                  {coupon && (
                    <div className="flex justify-between text-success">
                      <span>{t('خصم', 'Discount')}</span>
                      <span>-{formatPrice(coupon.discount_amount, lang)}</span>
                    </div>
                  )}
                </div>
                <div className="border-t pt-3 flex justify-between font-bold text-base">
                  <span>{t('الإجمالي', 'Total')}</span>
                  <span className="text-primary">{formatPrice(total, lang)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
