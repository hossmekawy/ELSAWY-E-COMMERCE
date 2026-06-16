'use client'
import { useState, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useCart } from '@/lib/hooks/useCart'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import { useSiteSettings } from '@/lib/hooks/useProducts'
import { trackMetaEvent } from '@/lib/metaPixel'
import { trackCartEvent } from '@/lib/hooks/usePageTracker'
import { trackGABeginCheckout, trackGAPurchase } from '@/lib/googleAnalytics'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import Link from 'next/link'
import Image from 'next/image'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

type Step = 'shipping' | 'payment' | 'review' | 'confirmed'

interface ShippingZone { id: number; country: string; state: string; price: string; estimated_days: string }

interface FormData {
  full_name: string; phone: string; email: string
  country: string; governorate: string; city: string; address: string; notes: string
}

const PAYMENT_METHODS = [
  { id: 'cash_on_delivery', ar: 'الدفع عند الاستلام', en: 'Cash on Delivery',
    icon: '💵', desc_ar: 'ادفع نقداً عند استلام طلبك', desc_en: 'Pay cash when your order arrives' },
  { id: 'instapay', ar: 'InstaPay', en: 'InstaPay',
    icon: '📲', desc_ar: 'تحويل فوري عبر InstaPay', desc_en: 'Instant transfer via InstaPay' },
  { id: 'vodafone_cash', ar: 'Vodafone Cash', en: 'Vodafone Cash',
    icon: '📱', desc_ar: 'دفع عبر Vodafone Cash', desc_en: 'Pay via Vodafone Cash' },
  { id: 'bank_transfer', ar: 'تحويل بنكي', en: 'Bank Transfer',
    icon: '🏦', desc_ar: 'تحويل مباشر للحساب البنكي', desc_en: 'Direct bank account transfer' },
]

const inputCls = 'w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors'
const labelCls = 'block text-xs font-semibold text-on-surface-variant mb-1.5'

const STEPS: { key: Step; ar: string; en: string }[] = [
  { key: 'shipping', ar: 'الشحن',    en: 'Shipping' },
  { key: 'payment',  ar: 'الدفع',    en: 'Payment' },
  { key: 'review',   ar: 'المراجعة', en: 'Review' },
  { key: 'confirmed',ar: 'تم الطلب', en: 'Confirmed' },
]

export default function CheckoutPage() {
  const { items, getTotal, clearCart, coupon, setCoupon } = useCart()
  const { user, accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const { data: settings } = useSiteSettings()

  const [step, setStep] = useState<Step>('shipping')
  const [formData, setFormData] = useState<FormData | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery')
  const [selectedZone, setSelectedZone] = useState<ShippingZone | null>(null)
  const [loading, setLoading] = useState(false)
  const [orderId, setOrderId] = useState<number | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const total = getTotal()
    const itemCount = items.reduce((s, i) => s + i.quantity, 0)
    trackCartEvent('checkout_start', { cartValue: total })
    trackGABeginCheckout(total, itemCount)
    trackMetaEvent('InitiateCheckout', {
      value: total,
      currency: 'EGP',
      num_items: itemCount,
      content_ids: items.map(i => i.product),
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const subtotal = getTotal()
  const discount = coupon?.discount_amount || 0
  const shippingFee = selectedZone ? parseFloat(selectedZone.price) : 0
  const total = subtotal + shippingFee - discount

  // Load shipping zones
  const { data: zonesData } = useQuery({
    queryKey: ['shipping-zones'],
    queryFn: () => api.get('/shipping-zones/').then(r => r.data?.results || r.data || []),
    staleTime: 1000 * 60 * 10,
  })
  const zones: ShippingZone[] = useMemo(() => zonesData || [], [zonesData])
  const countries = useMemo(
    () => Array.from(new Set(zones.map(z => z.country))).sort(),
    [zones]
  )

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      full_name: user ? `${user.first_name} ${user.last_name}`.trim() : '',
      phone: user?.phone || '',
      email: user?.email || '',
      country: 'Egypt',
      governorate: '', city: '', address: '', notes: '',
    },
  })

  const watchCountry = watch('country')
  const watchGov = watch('governorate')

  // When country changes, reset governorate and zone
  useEffect(() => {
    setValue('governorate', '')
    setSelectedZone(null)
  }, [watchCountry, setValue])

  // When governorate changes, auto-select zone
  useEffect(() => {
    if (!watchCountry || !watchGov) { setSelectedZone(null); return }
    const zone = zones.find(z => z.country === watchCountry && z.state === watchGov)
    setSelectedZone(zone || null)
  }, [watchGov, watchCountry, zones])

  const statesForCountry = zones.filter(z => z.country === watchCountry).map(z => z.state).sort()

  /* ── Avoid hydration mismatch: cart is loaded from localStorage on the client ── */
  if (!mounted) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (items.length === 0 && step !== 'confirmed') return (
    <div className="bg-surface min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-on-surface-variant mb-6">
          {t('السلة فارغة', 'Cart is empty')}
        </p>
        <Link href="/products"
          className="bg-primary text-white font-semibold px-8 py-3 rounded hover:bg-primary/90 transition-colors">
          {t('تصفح المنتجات', 'Browse Products')}
        </Link>
      </div>
    </div>
  )

  const onShippingSubmit = (data: FormData) => {
    setFormData(data)
    setStep('payment')
    window.scrollTo(0, 0)
  }

  const placeOrder = async () => {
    if (!formData) return
    if (items.length === 0) {
      toast.error(t('السلة فارغة', 'Cart is empty'))
      return
    }
    setLoading(true)
    try {
      const headers: Record<string, string> = {}
      if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`
      const res = await api.post('/orders/place/', {
        ...formData,
        shipping_zone_id: selectedZone?.id ?? null,
        payment_method: paymentMethod,
        shipping_fee: shippingFee,
        coupon_code: coupon?.code ?? '',
        items: items.map(item => ({ product_id: item.product, quantity: item.quantity })),
      }, { headers })
      setOrderId(res.data.id)

      // Fire Meta Pixel "Purchase" event once, deduped by the created order's ID
      if (settings?.meta_pixel_enabled && settings?.meta_pixel_track_purchases) {
        trackMetaEvent('Purchase', {
          value: total,
          currency: 'EGP',
          content_ids: items.map(item => item.product),
          content_type: 'product',
          num_items: items.reduce((sum, item) => sum + item.quantity, 0),
        }, `order_${res.data.id}`)
      }

      trackCartEvent('checkout_complete', { cartValue: total })

      // Fire GA4 purchase event
      trackGAPurchase({
        orderId: res.data.id,
        value: total,
        items: items.map(item => ({
          id: item.product,
          name: item.product_detail?.name_ar || '',
          price: parseFloat(item.product_detail?.effective_price || '0'),
          quantity: item.quantity,
        })),
      })

      clearCart()
      setStep('confirmed')
      window.scrollTo(0, 0)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      const msg = e?.response?.data?.detail
      toast.error(msg || t('حدث خطأ في تأكيد الطلب', 'Order placement failed'))
    } finally {
      setLoading(false)
    }
  }

  const applyCoupon = async () => {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    try {
      const res = await api.post('/orders/validate-coupon/', {
        code: couponCode,
        order_total: subtotal,
      }, accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {})
      setCoupon({ code: couponCode, discount_amount: res.data.discount_amount })
      toast.success(t('تم تطبيق الكوبون', 'Coupon applied'))
    } catch {
      toast.error(t('كوبون غير صالح أو منتهي الصلاحية', 'Invalid or expired coupon'))
    } finally {
      setCouponLoading(false)
    }
  }

  const stepIdx = STEPS.findIndex(s => s.key === step)

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">

        {/* Step bar */}
        <div className="flex items-center justify-center mb-10">
          {STEPS.filter(s => s.key !== 'confirmed').map((s, i) => {
            const done = stepIdx > i
            const active = stepIdx === i
            return (
              <div key={s.key} className="flex items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${
                    done ? 'bg-green-500 text-white' : active ? 'bg-primary text-white' : 'bg-surface-container text-on-surface-variant'
                  }`}>
                    {done ? '✓' : i + 1}
                  </div>
                  <span className={`text-[10px] font-medium hidden sm:block ${
                    active ? 'text-primary' : done ? 'text-green-500' : 'text-on-surface-variant/50'
                  }`}>
                    {lang === 'ar' ? s.ar : s.en}
                  </span>
                </div>
                {i < 2 && (
                  <div className={`w-12 sm:w-20 h-0.5 mx-2 mb-4 transition-colors rounded-full ${done ? 'bg-green-500' : 'bg-outline-variant'}`} />
                )}
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">

            {/* ── STEP 1: Shipping ── */}
            {step === 'shipping' && (
              <div className="bg-white border border-outline-variant rounded-lg p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1 h-6 bg-primary rounded-full flex-shrink-0" />
                  <h2 className="font-bold text-xl text-on-surface">
                    {t('بيانات الشحن', 'Shipping Details')}
                  </h2>
                </div>

                {!user && (
                  <div className="mb-6 flex items-center gap-2 text-xs text-on-surface-variant bg-surface-container rounded-lg px-4 py-3">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>
                      {t('يمكنك الشراء بدون حساب · ', 'You can buy without an account · ')}
                      <Link href={`/auth/login?next=/checkout`} className="text-primary font-medium hover:underline">
                        {t('تسجيل الدخول', 'Sign in')}
                      </Link>
                      {t(' لتتبع طلباتك لاحقاً', ' to track your orders later')}
                    </span>
                  </div>
                )}

                <form onSubmit={handleSubmit(onShippingSubmit)} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>{t('الاسم الكامل', 'Full Name')} *</label>
                      <input {...register('full_name', { required: true })}
                        className={`${inputCls} ${errors.full_name ? 'border-secondary/50' : ''}`} />
                    </div>
                    <div>
                      <label className={labelCls}>{t('رقم الهاتف', 'Phone')} *</label>
                      <input type="tel" dir="ltr"
                        placeholder="01xxxxxxxxx"
                        {...register('phone', {
                          required: t('رقم الهاتف مطلوب', 'Phone number is required'),
                          pattern: {
                            value: /^[0-9+\s()-]{7,20}$/,
                            message: t('رقم الهاتف غير صحيح', 'Invalid phone number'),
                          },
                        })}
                        className={`${inputCls} ${errors.phone ? 'border-red-400' : ''}`} />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-red-500">{errors.phone.message as string}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>
                      {t('البريد الإلكتروني', 'Email')}
                      <span className="ms-1.5 text-[10px] font-normal text-on-surface-variant/60 bg-surface-container px-1.5 py-0.5 rounded">
                        {t('اختياري', 'optional')}
                      </span>
                    </label>
                    <input type="email" dir="ltr" {...register('email')}
                      placeholder={t('example@email.com', 'example@email.com')}
                      className={inputCls} />
                  </div>

                  {/* Country + State */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>{t('الدولة', 'Country')} *</label>
                      <select {...register('country', { required: true })} className={inputCls}>
                        {countries.length > 0
                          ? countries.map(c => <option key={c} value={c}>{c}</option>)
                          : <option value="Egypt">Egypt</option>
                        }
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>{t('المحافظة / الولاية', 'Governorate / State')} *</label>
                      <select {...register('governorate', { required: true })}
                        className={`${inputCls} ${errors.governorate ? 'border-secondary/50' : ''}`}>
                        <option value="">{t('اختر...', 'Choose...')}</option>
                        {statesForCountry.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      {selectedZone && (
                        <p className="mt-1.5 text-xs text-green-600">
                          {t('سعر الشحن:', 'Shipping:')} {formatPrice(parseFloat(selectedZone.price), lang)}
                          {selectedZone.estimated_days && ` · ${selectedZone.estimated_days}`}
                        </p>
                      )}
                      {watchGov && !selectedZone && statesForCountry.length > 0 && (
                        <p className="mt-1.5 text-xs text-amber-600">
                          {t('لا يوجد شحن لهذه المنطقة', 'No shipping for this area')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>{t('المدينة', 'City')} *</label>
                    <input {...register('city', { required: true })}
                      className={`${inputCls} ${errors.city ? 'border-secondary/50' : ''}`} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('العنوان التفصيلي', 'Detailed Address')} *</label>
                    <input {...register('address', { required: true })}
                      placeholder={t('الشارع، رقم المبنى، الدور...', 'Street, building number, floor...')}
                      className={`${inputCls} ${errors.address ? 'border-secondary/50' : ''}`} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('ملاحظات إضافية', 'Notes')}</label>
                    <textarea rows={3} {...register('notes')}
                      placeholder={t('أي تعليمات خاصة بالتوصيل...', 'Any special delivery instructions...')}
                      className={`${inputCls} resize-none`} />
                  </div>

                  <button type="submit"
                    className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 rounded transition-colors flex items-center justify-center gap-2">
                    {t('متابعة لاختيار طريقة الدفع', 'Continue to Payment')}
                    <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </button>
                </form>
              </div>
            )}

            {/* ── STEP 2: Payment ── */}
            {step === 'payment' && (
              <div className="space-y-4">
                <div className="bg-white border border-outline-variant rounded-lg p-6 sm:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6 bg-primary rounded-full flex-shrink-0" />
                    <h2 className="font-bold text-xl text-on-surface">
                      {t('طريقة الدفع', 'Payment Method')}
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {PAYMENT_METHODS.map(pm => (
                      <button key={pm.id} type="button" onClick={() => setPaymentMethod(pm.id)}
                        className={`w-full flex items-center gap-4 p-4 border-2 rounded-lg transition-all text-start ${
                          paymentMethod === pm.id
                            ? 'border-primary bg-primary/5'
                            : 'border-outline-variant hover:border-primary/50'
                        }`}>
                        <span className="text-2xl flex-shrink-0">{pm.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`font-semibold text-sm ${paymentMethod === pm.id ? 'text-primary' : 'text-on-surface'}`}>
                            {lang === 'ar' ? pm.ar : pm.en}
                          </p>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {lang === 'ar' ? pm.desc_ar : pm.desc_en}
                          </p>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          paymentMethod === pm.id ? 'border-primary' : 'border-outline-variant'
                        }`}>
                          {paymentMethod === pm.id && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep('shipping')}
                    className="flex-1 text-sm font-medium text-on-surface-variant border border-outline-variant rounded hover:border-outline py-3 transition-colors">
                    {t('رجوع', 'Back')}
                  </button>
                  <button onClick={() => { setStep('review'); window.scrollTo(0, 0) }}
                    className="flex-1 bg-primary hover:bg-primary/90 text-white font-semibold py-3 rounded transition-colors">
                    {t('مراجعة الطلب', 'Review Order')}
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: Review ── */}
            {step === 'review' && formData && (
              <div className="space-y-4">
                {/* Shipping summary */}
                <div className="bg-white border border-outline-variant rounded-lg p-5">
                  <div className="flex items-center justify-between mb-4">
                    <p className="font-semibold text-on-surface">{t('بيانات الشحن', 'Shipping Info')}</p>
                    <button onClick={() => setStep('shipping')}
                      className="text-xs text-primary hover:underline">{t('تعديل', 'Edit')}</button>
                  </div>
                  <div className="text-sm text-on-surface-variant space-y-1.5">
                    <p className="text-on-surface font-medium">{formData.full_name} · {formData.phone}</p>
                    {formData.email && <p>{formData.email}</p>}
                    <p>{formData.address}، {formData.city}، {formData.governorate}، {formData.country}</p>
                    {formData.notes && <p className="italic">{formData.notes}</p>}
                    {selectedZone && (
                      <p className="text-green-600 text-xs mt-2">
                        📦 {t('الشحن عبر:', 'Shipping via:')} {selectedZone.country} — {selectedZone.state}
                        {selectedZone.estimated_days && ` · ${selectedZone.estimated_days}`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Payment summary */}
                <div className="bg-white border border-outline-variant rounded-lg p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-semibold text-on-surface">{t('طريقة الدفع', 'Payment Method')}</p>
                    <button onClick={() => setStep('payment')}
                      className="text-xs text-primary hover:underline">{t('تعديل', 'Edit')}</button>
                  </div>
                  {(() => {
                    const pm = PAYMENT_METHODS.find(p => p.id === paymentMethod)
                    return pm ? (
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{pm.icon}</span>
                        <span className="font-medium text-on-surface">
                          {lang === 'ar' ? pm.ar : pm.en}
                        </span>
                      </div>
                    ) : null
                  })()}
                </div>

                {/* Items */}
                <div className="bg-white border border-outline-variant rounded-lg p-5">
                  <p className="font-semibold text-on-surface mb-4">{t('عناصر الطلب', 'Order Items')}</p>
                  <div className="space-y-3">
                    {items.map(item => (
                      <div key={item.id} className="flex justify-between items-center text-sm">
                        <span className="text-on-surface-variant flex-1 me-3 line-clamp-1">
                          {lang === 'ar' ? item.product_detail.name_ar : (item.product_detail.name_en || item.product_detail.name_ar)}
                          <span className="text-on-surface-variant/50 ms-2">× {item.quantity}</span>
                        </span>
                        <span className="font-semibold text-primary flex-shrink-0">
                          {formatPrice(parseFloat(item.product_detail.effective_price) * item.quantity, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep('payment')}
                    className="flex-1 text-sm font-medium text-on-surface-variant border border-outline-variant rounded hover:border-outline py-3 transition-colors">
                    {t('رجوع', 'Back')}
                  </button>
                  <button onClick={placeOrder} disabled={loading}
                    className="flex-1 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-3 rounded transition-colors flex items-center justify-center gap-2">
                    {loading
                      ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : t('تأكيد الطلب', 'Place Order')}
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 4: Confirmed ── */}
            {step === 'confirmed' && (
              <div className="bg-white border border-outline-variant rounded-lg p-8 sm:p-12 text-center">
                <div className="w-20 h-20 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-primary mb-2">
                  {t('تم استلام طلبك!', 'Order Placed!')}
                </h2>
                <p className="text-lg font-semibold text-on-surface mb-2">#{orderId}</p>
                <p className="text-on-surface-variant text-sm mb-4">
                  {t('سيتم التواصل معك قريباً عبر رقم الهاتف لتأكيد الطلب', 'We will contact you shortly via phone to confirm your order')}
                </p>

                {!user && (
                  <div className="bg-primary/5 border border-primary/20 rounded-lg px-5 py-4 mb-8 text-sm text-on-surface-variant">
                    <p className="font-medium text-on-surface mb-1">
                      {t('هل تريد متابعة طلباتك؟', 'Want to track your orders?')}
                    </p>
                    <p className="mb-3 text-xs">
                      {t('أنشئ حساباً مجاناً لمتابعة كل طلباتك في أي وقت', 'Create a free account to track all your orders anytime')}
                    </p>
                    <Link href="/auth/register"
                      className="inline-block text-primary font-semibold text-sm hover:underline">
                      {t('إنشاء حساب مجاني', 'Create Free Account')}
                    </Link>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  {user && (
                    <Link href="/account/orders"
                      className="border-2 border-secondary text-secondary font-medium px-8 py-3 rounded hover:bg-secondary hover:text-white transition-colors">
                      {t('متابعة طلباتي', 'My Orders')}
                    </Link>
                  )}
                  <Link href="/products"
                    className="bg-primary hover:bg-primary/90 text-white font-medium px-8 py-3 rounded transition-colors">
                    {t('متابعة التسوق', 'Continue Shopping')}
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          {step !== 'confirmed' && (
            <div>
              <OrderSummary
                items={items}
                lang={lang}
                t={t}
                coupon={coupon}
                couponCode={couponCode}
                setCouponCode={setCouponCode}
                couponLoading={couponLoading}
                applyCoupon={applyCoupon}
                setCoupon={setCoupon}
                discount={discount}
                subtotal={subtotal}
                selectedZone={selectedZone}
                shippingFee={shippingFee}
                total={total}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Order summary sidebar ────────────────────────────────────────────────────

interface OrderSummaryProps {
  items: ReturnType<typeof useCart>['items']
  lang: 'ar' | 'en'
  t: (ar: string, en: string) => string
  coupon: ReturnType<typeof useCart>['coupon']
  couponCode: string
  setCouponCode: (v: string) => void
  couponLoading: boolean
  applyCoupon: () => void
  setCoupon: ReturnType<typeof useCart>['setCoupon']
  discount: number
  subtotal: number
  selectedZone: ShippingZone | null
  shippingFee: number
  total: number
}

function OrderSummary({
  items, lang, t, coupon, couponCode, setCouponCode, couponLoading, applyCoupon,
  setCoupon, discount, subtotal, selectedZone, shippingFee, total,
}: OrderSummaryProps) {
  return (
    <div className="bg-white border border-outline-variant rounded-lg p-5 sticky top-20">
      <p className="font-semibold text-on-surface mb-4">
        {t('ملخص الطلب', 'Order Summary')}
      </p>

      <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
        {items.map(item => {
          const name = lang === 'ar' ? item.product_detail.name_ar : (item.product_detail.name_en || item.product_detail.name_ar)
          return (
            <div key={item.id} className="flex items-center gap-3">
              <div className="relative w-10 h-10 bg-surface flex-shrink-0 overflow-hidden rounded border border-outline-variant">
                {item.product_detail.main_image && (
                  <Image src={item.product_detail.main_image} alt={name} fill className="object-contain p-1" unoptimized />
                )}
              </div>
              <p className="text-xs text-on-surface-variant flex-1 line-clamp-2 leading-tight">{name}</p>
              <div className="text-end flex-shrink-0">
                <p className="font-semibold text-sm text-primary">{formatPrice(parseFloat(item.product_detail.effective_price) * item.quantity, lang)}</p>
                <p className="text-[10px] text-on-surface-variant">× {item.quantity}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Coupon */}
      <div className="border-t border-outline-variant pt-4 mb-1">
        {coupon ? (
          <div className="flex items-center justify-between bg-primary/5 border border-primary/30 rounded px-3 py-2.5">
            <div>
              <span className="font-mono font-bold text-primary tracking-widest text-sm">{coupon.code}</span>
              <p className="text-xs text-green-600 mt-0.5">
                {t('خصم', 'Discount')} {formatPrice(discount, lang)}
              </p>
            </div>
            <button onClick={() => setCoupon(null)}
              className="text-xs text-secondary hover:text-secondary/80 transition-colors">
              {t('إزالة', 'Remove')}
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
              placeholder={t('كود الخصم', 'Discount code')}
              className="flex-1 border border-outline-variant rounded px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors bg-white"
            />
            <button onClick={applyCoupon} disabled={couponLoading}
              className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-medium px-4 py-2 rounded text-sm transition-colors flex-shrink-0">
              {couponLoading
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : t('تطبيق', 'Apply')}
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-outline-variant pt-4 space-y-2.5 text-sm">
        <div className="flex justify-between text-on-surface-variant">
          <span>{t('المجموع الفرعي', 'Subtotal')}</span>
          <span className="font-semibold text-on-surface">{formatPrice(subtotal, lang)}</span>
        </div>
        <div className="flex justify-between text-on-surface-variant">
          <span>{t('الشحن', 'Shipping')}</span>
          <span className={`font-semibold ${selectedZone ? 'text-on-surface' : 'text-on-surface-variant/50'}`}>
            {selectedZone ? formatPrice(shippingFee, lang) : t('اختر المنطقة', '—')}
          </span>
        </div>
        {coupon && (
          <div className="flex justify-between text-green-600">
            <span>{t('الخصم', 'Discount')}</span>
            <span className="font-semibold">-{formatPrice(discount, lang)}</span>
          </div>
        )}
        <div className="border-t border-outline-variant pt-3 flex justify-between">
          <span className="font-bold text-base text-on-surface">{t('الإجمالي', 'Total')}</span>
          <span className="font-bold text-2xl text-primary">{formatPrice(total, lang)}</span>
        </div>
        {selectedZone?.estimated_days && (
          <p className="text-xs text-green-600">
            ⏱ {t('التوصيل:', 'Delivery:')} {selectedZone.estimated_days}
          </p>
        )}
      </div>
    </div>
  )
}
