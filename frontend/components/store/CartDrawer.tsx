'use client'
import { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon, TrashIcon } from '@heroicons/react/24/outline'
import Image from 'next/image'
import Link from 'next/link'
import { useCart } from '@/lib/hooks/useCart'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import Button from '@/components/shared/Button'

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { items, removeItem, updateQuantity, getTotal } = useCart()
  const { lang, t } = useLanguage()
  const total = getTotal()

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-in-out duration-300" enterFrom="opacity-0" enterTo="opacity-100"
          leave="ease-in-out duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50 transition-opacity" />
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
                <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                  <div className="flex h-full flex-col bg-white shadow-xl">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 bg-primary text-white">
                      <Dialog.Title className="text-lg font-bold">
                        {t('سلة التسوق', 'Shopping Cart')}
                        {items.length > 0 && (
                          <span className="ms-2 bg-white text-primary text-sm px-2 py-0.5 rounded-full font-bold">
                            {items.length}
                          </span>
                        )}
                      </Dialog.Title>
                      <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
                        aria-label="إغلاق"
                      >
                        <XMarkIcon className="h-5 w-5" />
                      </button>
                    </div>

                    {/* Items */}
                    <div className="flex-1 overflow-y-auto px-6 py-4">
                      {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
                          <svg className="w-16 h-16 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          <p className="font-medium text-gray-500">
                            {t('السلة فارغة', 'Cart is empty')}
                          </p>
                          <Link
                            href="/products"
                            onClick={onClose}
                            className="mt-4 text-primary text-sm hover:underline"
                          >
                            {t('تصفح المنتجات', 'Browse Products')}
                          </Link>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {items.map((item) => (
                            <div key={item.id} className="flex gap-4 p-3 bg-gray-50 rounded-xl">
                              <div className="relative w-16 h-16 flex-shrink-0 bg-white rounded-lg overflow-hidden border">
                                {item.product_detail.main_image ? (
                                  <Image src={item.product_detail.main_image} alt="" fill className="object-contain p-1" />
                                ) : (
                                  <div className="w-full h-full bg-gray-100" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 line-clamp-2">
                                  {lang === 'ar' ? item.product_detail.name_ar : item.product_detail.name_en}
                                </p>
                                <p className="text-sm font-bold text-primary mt-1">
                                  {formatPrice(item.product_detail.effective_price, lang)}
                                </p>
                                <div className="flex items-center justify-between mt-2">
                                  <div className="flex items-center border border-gray-200 rounded-lg">
                                    <button
                                      onClick={() => updateQuantity(item.product, Math.max(1, item.quantity - 1))}
                                      className="px-2.5 py-1 text-gray-600 hover:text-primary hover:bg-gray-100 rounded-s-lg"
                                    >-</button>
                                    <span className="px-3 py-1 text-sm font-semibold min-w-[2rem] text-center">{item.quantity}</span>
                                    <button
                                      onClick={() => updateQuantity(item.product, item.quantity + 1)}
                                      className="px-2.5 py-1 text-gray-600 hover:text-primary hover:bg-gray-100 rounded-e-lg"
                                    >+</button>
                                  </div>
                                  <button
                                    onClick={() => removeItem(item.product)}
                                    className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                                    aria-label="حذف"
                                  >
                                    <TrashIcon className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    {items.length > 0 && (
                      <div className="border-t px-6 py-5 space-y-4">
                        <div className="flex items-center justify-between text-base font-bold">
                          <span>{t('الإجمالي:', 'Total:')}</span>
                          <span className="text-primary text-lg">{formatPrice(total, lang)}</span>
                        </div>
                        <Link href="/checkout" onClick={onClose}>
                          <Button variant="primary" fullWidth size="lg">
                            {t('إتمام الشراء', 'Checkout')}
                          </Button>
                        </Link>
                        <Link href="/cart" onClick={onClose}>
                          <Button variant="outline" fullWidth>
                            {t('عرض السلة', 'View Cart')}
                          </Button>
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
