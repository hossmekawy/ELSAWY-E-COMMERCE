'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { TrashIcon } from '@heroicons/react/24/outline'
import { useCart } from '@/lib/hooks/useCart'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useAuth } from '@/lib/auth/AuthContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function CartPage() {
  const { items, removeItem, updateQuantity, getTotal, getItemCount, coupon, setCoupon, clearCart } = useCart()
  const { t, lang } = useLanguage()
  const { accessToken } = useAuth()
  const [couponCode, setCouponCode] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const subtotal = getTotal()
  const discount = coupon?.discount_amount || 0
  const total = subtotal - discount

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

  /* ── Avoid hydration mismatch: cart is loaded from localStorage on the client ── */
  if (!mounted) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  /* ── Empty state ── */
  if (items.length === 0) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-24 h-24 bg-white border border-outline-variant rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-on-surface-variant/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-on-surface mb-2">
            {t('السلة فارغة', 'Cart is Empty')}
          </h2>
          <p className="text-on-surface-variant text-sm mb-8">
            {t('لم تضف أي منتجات بعد', 'You have not added any products yet')}
          </p>
          <Link href="/products"
            className="inline-block bg-primary text-white px-8 py-3 rounded font-medium hover:bg-primary/90 transition-colors">
            {t('تصفح المنتجات', 'Browse Products')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">

        {/* Header */}
        <div className="flex items-end justify-between mb-8 border-b border-outline-variant pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-1 h-6 bg-primary rounded-full flex-shrink-0" />
              <h1 className="text-2xl sm:text-3xl font-bold text-on-surface leading-none">
                {t('سلة التسوق', 'Shopping Cart')}
              </h1>
            </div>
            <p className="text-on-surface-variant text-sm ps-4 mt-0.5">
              {getItemCount()} {t('منتج', 'items')}
            </p>
          </div>
          <button onClick={clearCart}
            className="text-xs text-secondary hover:text-secondary/80 transition-colors flex items-center gap-1.5">
            <TrashIcon className="w-3.5 h-3.5" />
            {t('مسح السلة', 'Clear Cart')}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Items list ── */}
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => {
              const name = lang === 'ar' ? item.product_detail.name_ar : (item.product_detail.name_en || item.product_detail.name_ar)
              const price = parseFloat(item.product_detail.effective_price)
              return (
                <div key={item.id} className="flex gap-4 bg-white border border-outline-variant rounded-lg hover:border-primary/30 transition-colors p-4">
                  {/* Image */}
                  <Link href={`/products/${item.product_detail.slug}`}
                    className="relative w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0 bg-surface overflow-hidden border border-outline-variant rounded hover:border-primary/40 transition-colors">
                    {item.product_detail.main_image ? (
                      <Image src={item.product_detail.main_image} alt={name} fill
                        className="object-contain p-2" unoptimized />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-on-surface-variant/20">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                      </div>
                    )}
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.product_detail.slug}`}
                      className="font-semibold text-sm sm:text-base text-on-surface hover:text-primary transition-colors line-clamp-2 leading-tight block mb-1">
                      {name}
                    </Link>
                    <p className="font-bold text-lg text-primary leading-none mb-3">
                      {formatPrice(price, lang)}
                    </p>

                    <div className="flex items-center justify-between flex-wrap gap-3">
                      {/* Qty control */}
                      <div className="flex items-center border border-outline-variant rounded bg-white overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.product, Math.max(1, item.quantity - 1))}
                          className="w-9 h-9 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface transition-colors"
                        >−</button>
                        <span className="w-9 h-9 flex items-center justify-center font-semibold text-on-surface border-x border-outline-variant">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product, item.quantity + 1)}
                          className="w-9 h-9 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface transition-colors"
                        >+</button>
                      </div>

                      <div className="flex items-center gap-4">
                        {/* Line total */}
                        <span className="font-bold text-lg text-on-surface">
                          {formatPrice(price * item.quantity, lang)}
                        </span>
                        {/* Remove */}
                        <button onClick={() => removeItem(item.product)}
                          className="text-xs text-secondary hover:text-secondary/80 transition-colors flex items-center gap-1">
                          <TrashIcon className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{t('حذف', 'Remove')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* ── Summary sidebar ── */}
          <div className="space-y-4">

            {/* Coupon */}
            <div className="bg-white border border-outline-variant rounded-lg p-5">
              <p className="font-semibold text-on-surface mb-4">
                {t('كوبون الخصم', 'Discount Coupon')}
              </p>
              {coupon ? (
                <div className="flex items-center justify-between bg-primary/5 border border-primary/30 rounded px-4 py-3">
                  <div>
                    <span className="font-mono font-bold text-primary tracking-widest">{coupon.code}</span>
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
                    placeholder={t('أدخل الكوبون', 'Enter code')}
                    className="flex-1 border border-outline-variant rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors bg-white"
                  />
                  <button onClick={applyCoupon} disabled={couponLoading}
                    className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-medium px-4 py-2.5 rounded transition-colors flex-shrink-0">
                    {couponLoading
                      ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : t('تطبيق', 'Apply')}
                  </button>
                </div>
              )}
            </div>

            {/* Order summary */}
            <div className="bg-white border border-outline-variant rounded-lg p-5">
              <p className="font-semibold text-on-surface mb-5">
                {t('ملخص الطلب', 'Order Summary')}
              </p>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-on-surface-variant">
                  <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                  <span className="font-semibold text-on-surface">{formatPrice(subtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>{t('رسوم الشحن', 'Shipping')}</span>
                  <span className="text-xs text-on-surface-variant/70">{t('تُحسب عند الدفع', 'Calculated at checkout')}</span>
                </div>
                {coupon && (
                  <div className="flex justify-between text-green-600">
                    <span>{t('الخصم', 'Discount')}</span>
                    <span className="font-semibold">-{formatPrice(discount, lang)}</span>
                  </div>
                )}
                <div className="border-t border-outline-variant pt-4 flex justify-between items-center">
                  <span className="font-bold text-base text-on-surface">
                    {t('الإجمالي', 'Total')}
                  </span>
                  <span className="font-bold text-2xl text-primary">{formatPrice(total, lang)}</span>
                </div>
                <p className="text-xs text-on-surface-variant/70 -mt-1">
                  {t('+ رسوم الشحن حسب منطقتك (تُحدد في صفحة الدفع)', '+ shipping fee based on your area (set at checkout)')}
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <Link href="/checkout"
                  className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 rounded transition-colors">
                  {t('إتمام الشراء', 'Proceed to Checkout')}
                  <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
                <Link href="/products"
                  className="flex items-center justify-center w-full text-sm font-medium text-on-surface-variant hover:text-on-surface border border-outline-variant hover:border-outline rounded py-2.5 transition-colors">
                  {t('متابعة التسوق', 'Continue Shopping')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
