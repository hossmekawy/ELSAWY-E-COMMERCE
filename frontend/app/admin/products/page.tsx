'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import Badge from '@/components/shared/Badge'
import Button from '@/components/shared/Button'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import toast from 'react-hot-toast'

export default function AdminProductsPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, search],
    queryFn: () => api.get('/admin/products/', { headers, params: { page, search: search || undefined } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { mutate: deleteProduct } = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/products/${id}/`, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحذف', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['admin-products'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'An error occurred')),
  })

  const products = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">{t('المنتجات', 'Products')}</h1>
        <Link href="/admin/products/new">
          <Button variant="primary" size="sm">
            + {t('منتج جديد', 'New Product')}
          </Button>
        </Link>
      </div>

      <div className="relative max-w-sm">
        <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          placeholder={t('بحث...', 'Search...')}
          className="w-full border border-gray-200 rounded-xl ps-9 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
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
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">SKU</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('السعر', 'Price')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('المخزون', 'Stock')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحالة', 'Status')}</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((p: { id: number; main_image?: string; name_ar: string; name_en: string; sku: string; price: string; sale_price?: string; stock: number; is_active: boolean }) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 relative overflow-hidden flex-shrink-0">
                          {p.main_image && <Image src={p.main_image} alt={p.name_ar} fill className="object-cover" />}
                        </div>
                        <p className="font-medium text-gray-900">{lang === 'ar' ? p.name_ar : p.name_en}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-gray-500">{p.sku}</td>
                    <td className="px-5 py-3 font-bold text-primary">{formatPrice(parseFloat(p.price), lang)}</td>
                    <td className="px-5 py-3">
                      <Badge variant={p.stock > 5 ? 'success' : p.stock > 0 ? 'warning' : 'danger'} size="sm">
                        {p.stock}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={p.is_active ? 'success' : 'gray'} size="sm">
                        {p.is_active ? t('نشط', 'Active') : t('مخفي', 'Hidden')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3 justify-end">
                        <Link href={`/admin/products/${p.id}/edit`} className="text-primary text-sm hover:underline">{t('تعديل', 'Edit')}</Link>
                        <button
                          onClick={() => { if (confirm(t('هل أنت متأكد من الحذف؟', 'Confirm delete?'))) deleteProduct(p.id) }}
                          className="text-red-500 text-sm hover:underline"
                        >
                          {t('حذف', 'Delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-400">{t('لا توجد منتجات', 'No products')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  )
}
