'use client'
import { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon, TrashIcon } from '@heroicons/react/24/outline'
import Image from 'next/image'
import Link from 'next/link'
import { useCart } from '@/lib/hooks/useCart'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'

export default function CartDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { items, removeItem, updateQuantity, getTotal, coupon } = useCart()
  const { lang, t } = useLanguage()
  const total = getTotal() - (coupon?.discount_amount || 0)

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="ease-in-out duration-300" enterFrom="opacity-0" enterTo="opacity-100"
          leave="ease-in-out duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 end-0 flex max-w-full ps-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-300"
                enterFrom="translate-x-full rtl:-translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-200"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full rtl:-translate-x-full"
              >
                <Dialog.Panel className="pointer-events-auto w-screen max-w-sm">
                  <div className="flex h-full flex-col bg-white border-s border-outline-variant shadow-xl">

                    {/* ── Header ── */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant flex-shrink-0 bg-primary">
                      <div className="flex items-center gap-3">
                        <Dialog.Title className="font-bold text-lg text-white">
                          {t('سلة التسوق', 'Cart')}
                        </Dialog.Title>
                        {items.length > 0 && (
                          <span className="text-sm bg-primary-container text-white px-2 py-0.5 rounded-full min-w-[22px] text-center font-semibold">
                            {items.length}
                          </span>
                        )}
                      </div>
                      <button onClick={onClose}
                        className="w-8 h-8 border border-white/30 rounded flex items-center justify-center text-white/70 hover:text-white hover:border-white/60 transition-colors">
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    </div>

                    {/* ── Items ── */}
                    <div className="flex-1 overflow-y-auto py-4 px-4 space-y-3 bg-surface">
                      {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-16">
                          <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mb-5">
                            <svg className="w-8 h-8 text-outline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                          </div>
                          <p className="font-semibold text-lg text-on-surface mb-1">
                            {t('السلة فارغة', 'Cart is empty')}
                          </p>
                          <p className="text-sm text-on-surface-variant mb-5">
                            {t('لم تضف أي منتجات بعد', 'You haven\'t added any products yet')}
                          </p>
                          <Link href="/products" onClick={onClose}
                            className="bg-primary text-white font-semibold px-6 py-2.5 rounded text-sm hover:bg-primary/90 transition-colors">
                            {t('تصفح المنتجات', 'Browse Products')}
                          </Link>
                        </div>
                      ) : (
                        items.map((item) => {
                          const name = lang === 'ar' ? item.product_detail.name_ar : (item.product_detail.name_en || item.product_detail.name_ar)
                          const price = parseFloat(item.product_detail.effective_price)
                          return (
                            <div key={item.id} className="flex gap-3 bg-white border border-outline-variant rounded-lg p-3">
                              {/* Image */}
                              <div className="relative w-16 h-16 flex-shrink-0 bg-surface-low rounded overflow-hidden">
                                {item.product_detail.main_image ? (
                                  <Image src={item.product_detail.main_image} alt={name} fill className="object-contain p-1.5" unoptimized />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-outline">
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                  </div>
                                )}
                              </div>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-on-surface line-clamp-2 leading-tight mb-1">
                                  {name}
                                </p>
                                <p className="font-bold text-base text-primary leading-none mb-2">
                                  {formatPrice(price, lang)}
                                </p>

                                <div className="flex items-center justify-between">
                                  {/* Qty */}
                                  <div className="flex items-center border border-outline-variant rounded overflow-hidden bg-surface-low">
                                    <button
                                      onClick={() => updateQuantity(item.product, Math.max(1, item.quantity - 1))}
                                      className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors font-medium"
                                    >−</button>
                                    <span className="w-8 h-7 flex items-center justify-center font-semibold text-sm text-on-surface border-x border-outline-variant">
                                      {item.quantity}
                                    </span>
                                    <button
                                      onClick={() => updateQuantity(item.product, item.quantity + 1)}
                                      className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors font-medium"
                                    >+</button>
                                  </div>

                                  {/* Line total + remove */}
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm text-on-surface-variant">
                                      {formatPrice(price * item.quantity, lang)}
                                    </span>
                                    <button onClick={() => removeItem(item.product)}
                                      className="w-6 h-6 flex items-center justify-center text-outline hover:text-error transition-colors"
                                      aria-label={t('حذف', 'Remove')}>
                                      <TrashIcon className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    {/* ── Footer ── */}
                    {items.length > 0 && (
                      <div className="border-t border-outline-variant px-4 py-4 space-y-3 flex-shrink-0 bg-white">
                        {/* Total */}
                        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                          <span className="font-medium text-on-surface-variant text-sm">
                            {t('الإجمالي', 'Total')}
                          </span>
                          <span className="font-bold text-2xl text-primary">{formatPrice(total, lang)}</span>
                        </div>

                        {/* Checkout */}
                        <Link href="/checkout" onClick={onClose}
                          className="flex items-center justify-center gap-2 w-full font-semibold text-base bg-primary hover:bg-primary/90 text-white py-3 rounded transition-colors">
                          {t('إتمام الشراء', 'Checkout')}
                          <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                          </svg>
                        </Link>

                        {/* View cart */}
                        <Link href="/cart" onClick={onClose}
                          className="flex items-center justify-center w-full text-sm font-medium text-on-surface-variant hover:text-primary border border-outline-variant hover:border-primary/40 py-2.5 rounded transition-colors">
                          {t('عرض السلة', 'View Cart')}
                        </Link>
                      </div>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  )
}
