'use client'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductForm, { ProductFormData } from '@/components/admin/ProductForm'
import { getApiErrorMessage } from '@/lib/utils/apiError'
import toast from 'react-hot-toast'

export default function NewProductPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const router = useRouter()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const { gallery_images, ...productData } = data

      // 1. Create the product
      const res = await api.post('/admin/products/', productData, { headers })
      const productId: number = res.data.id

      // 2. Attach gallery images (if any) to the newly created product
      if (gallery_images.length > 0) {
        await Promise.all(
          gallery_images.map((img, idx) =>
            api.post(`/admin/products/${productId}/images/`, {
              image: img.image,
              alt_text: img.alt_text || '',
              order: idx,
            }, { headers })
          )
        )
      }

      return res
    },
    onSuccess: () => {
      toast.success(t('تم إضافة المنتج', 'Product created'))
      router.push('/products')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, lang) || t('حدث خطأ', 'An error occurred')),
  })

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('منتج جديد', 'New Product')}</h1>
      </div>
      <ProductForm
        onSubmit={(data) => mutate(data)}
        loading={isPending}
        submitLabel={t('إضافة المنتج', 'Add Product')}
      />
    </div>
  )
}
