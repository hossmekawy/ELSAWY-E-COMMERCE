'use client'
import { use } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductForm, { ProductFormData } from '@/components/admin/ProductForm'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

interface Props { params: Promise<{ slug: string }> }

export default function EditProductPage({ params }: Props) {
  const { slug } = use(params)
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const router = useRouter()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: product, isLoading } = useQuery({
    queryKey: ['admin-product', slug],
    queryFn: () => api.get(`/admin/products/${slug}/`, { headers }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { mutate, isPending } = useMutation({
    mutationFn: (data: ProductFormData) => api.patch(`/admin/products/${slug}/`, data, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-product', slug] })
      router.push('/products')
    },
    onError: () => toast.error(t('حدث خطأ', 'An error occurred')),
  })

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!product) return <div className="text-center py-16 text-gray-400">{t('المنتج غير موجود', 'Product not found')}</div>

  const defaultValues: Partial<ProductFormData> = {
    name_ar: product.name_ar,
    name_en: product.name_en,
    description_ar: product.description_ar || '',
    description_en: product.description_en || '',
    category: product.category?.id || '',
    brand: product.brand?.id || '',
    sku: product.sku,
    price: parseFloat(product.price),
    sale_price: product.sale_price ? parseFloat(product.sale_price) : '',
    stock: product.stock,
    is_active: product.is_active,
    is_featured: product.is_featured,
    is_new_arrival: product.is_new_arrival,
    main_image: product.main_image || null,
    specs: product.specs || [],
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{t('تعديل المنتج', 'Edit Product')}</h1>
      <ProductForm
        defaultValues={defaultValues}
        onSubmit={(data) => mutate(data)}
        loading={isPending}
        submitLabel={t('حفظ التغييرات', 'Save Changes')}
      />
    </div>
  )
}
