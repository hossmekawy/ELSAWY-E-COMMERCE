'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useCart } from '@/lib/hooks/useCart'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useAuth } from '@/lib/auth/AuthContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import Button from '@/components/shared/Button'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function CartPage() {
  const { items, removeItem, updateQuantity, getTotal, getItemCount, coupon, setCoupon, clearCart } = useCart()
  const { t, lang } = useLanguage()
  const { accessToken } = useAuth()
  const [couponCode, setCouponCode] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)

  const SHIPPING_FEE = 50
  const subtotal = getTotal()
  const discount = coupon?.discount_amount || 0
  const total = subtotal + SHIPPING_FEE - discount

  const applyCoupon = async () => {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    try {
      const res = await api.post('/orders/validate-coupon/', {
        code: couponCode,
        order_total: subtotal,
      }, accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {})
      setCoupon({ code: couponCode, discount_amount: res.data.discount_amount })
      toast.success(t('تم تطبيق الكوبون بنجاح', 'Coupon applied'))
    } catch {
      toast.error(t('كوبون غير صالح أو منتهي الصلاحية', 'Invalid or expired coupon'))
    } finally {
      setCouponLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9m5-9v9m4-9v9m4-9l2 9" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-3">{t('السلة فارغة', 'Your cart is empty')}</h2>
        <p className="text-gray-500 mb-8">{t('لم تضف أي منتجات بعد', 'You have not added any products yet')}</p>
        <Link href="/products">
          <Button variant="primary" size="lg">{t('تصفح المنتجات', 'Browse Products')}</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {t('سلة التسوق', 'Shopping Cart')}
        <span className="text-gray-400 font-normal text-base ms-2">({getItemCount()} {t('منتج', 'items')})</span>
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items list */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4">
              <div className="w-20 h-20 flex-shrink-0 relative bg-gray-50 rounded-lg overflow-hidden">
                {item.product_detail.main_image ? (
                  <Image src={item.product_detail.main_image} alt={item.product_detail.name_ar} fill className="object-contain p-1" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">
                  {lang === 'ar' ? item.product_detail.name_ar : item.product_detail.name_en}
                </h3>
                <p className="text-primary font-bold mt-1">
                  {formatPrice(parseFloat(item.product_detail.effective_price), lang)}
                </p>

                <div className="flex items-center gap-3 mt-3">
                  <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => updateQuantity(item.product, Math.max(1, item.quantity - 1))}
                      className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 text-gray-600"
                    >−</button>
                    <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product, item.quantity + 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 text-gray-600"
                    >+</button>
                  </div>
                  <button
                    onClick={() => removeItem(item.product)}
                    className="text-sm text-red-500 hover:text-red-700"
                  >
                    {t('حذف', 'Remove')}
                  </button>
                </div>
              </div>

              <div className="text-end flex-shrink-0">
                <p className="font-bold text-gray-900">
                  {formatPrice(parseFloat(item.product_detail.effective_price) * item.quantity, lang)}
                </p>
              </div>
            </div>
          ))}

          <button onClick={clearCart} className="text-sm text-red-400 hover:text-red-600">
            {t('مسح السلة', 'Clear Cart')}
          </button>
        </div>

        {/* Summary */}
        <div className="space-y-4">
          {/* Coupon */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="font-semibold text-gray-900 mb-3">{t('كوبون الخصم', 'Discount Coupon')}</p>
            {coupon ? (
              <div className="flex items-center justify-between bg-green-50 rounded-lg px-3 py-2">
                <span className="text-green-700 font-mono font-bold">{coupon.code}</span>
                <button onClick={() => setCoupon(null)} className="text-red-400 hover:text-red-600 text-sm">
                  {t('إزالة', 'Remove')}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder={t('أدخل الكوبون', 'Enter coupon code')}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <Button variant="outline" size="sm" onClick={applyCoupon} loading={couponLoading}>
                  {t('تطبيق', 'Apply')}
                </Button>
              </div>
            )}
          </div>

          {/* Order summary */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h3 className="font-bold text-gray-900 mb-4">{t('ملخص الطلب', 'Order Summary')}</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                <span>{formatPrice(subtotal, lang)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{t('رسوم الشحن', 'Shipping')}</span>
                <span>{formatPrice(SHIPPING_FEE, lang)}</span>
              </div>
              {coupon && (
                <div className="flex justify-between text-green-600">
                  <span>{t('الخصم', 'Discount')}</span>
                  <span>-{formatPrice(discount, lang)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between font-bold text-base">
                <span>{t('الإجمالي', 'Total')}</span>
                <span className="text-primary">{formatPrice(total, lang)}</span>
              </div>
            </div>

            <Link href="/checkout" className="block mt-4">
              <Button variant="primary" fullWidth size="lg">
                {t('إتمام الشراء', 'Proceed to Checkout')}
              </Button>
            </Link>
            <Link href="/products" className="block mt-2">
              <Button variant="ghost" fullWidth size="sm">
                {t('متابعة التسوق', 'Continue Shopping')}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
