'use client'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductForm, { ProductFormData } from '@/components/admin/ProductForm'
import toast from 'react-hot-toast'

export default function NewProductPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const router = useRouter()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { mutate, isPending } = useMutation({
    mutationFn: (data: ProductFormData) => api.post('/admin/products/', data, { headers }),
    onSuccess: () => {
      toast.success(t('تم إضافة المنتج', 'Product created'))
      router.push('/products')
    },
    onError: () => toast.error(t('حدث خطأ', 'An error occurred')),
  })

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{t('منتج جديد', 'New Product')}</h1>
      <ProductForm
        onSubmit={(data) => mutate(data)}
        loading={isPending}
        submitLabel={t('إضافة المنتج', 'Add Product')}
      />
    </div>
  )
}
