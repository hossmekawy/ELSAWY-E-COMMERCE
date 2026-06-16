'use client'

import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductForm, { ProductFormData, GalleryImage } from '@/components/admin/ProductForm'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import { getApiErrorMessage } from '@/lib/utils/apiError'
import toast from 'react-hot-toast'

interface Props { params: { slug: string } }

export default function EditProductPage({ params }: Props) {
  const { slug } = params
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const router = useRouter()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: product, isLoading } = useQuery({
    queryKey: ['admin-product', slug],
    queryFn: () => api.get(`/admin/products/${slug}/`, { headers }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const { gallery_images, ...productData } = data

      // 1. Save core product data (includes video_url)
      const res = await api.patch(`/admin/products/${slug}/`, productData, { headers })

      // 2. Sync gallery: delete removed images, create new ones
      const originalImages: GalleryImage[] = product?.images || []
      const originalIds = new Set(originalImages.map((i: GalleryImage) => i.id).filter(Boolean))
      const keptIds = new Set(gallery_images.filter(i => i.id).map(i => i.id))

      const toDelete = Array.from(originalIds).filter(id => !keptIds.has(id))
      const toCreate = gallery_images.filter(i => !i.id)

      await Promise.all([
        ...toDelete.map(id =>
          api.delete(`/admin/product-images/${id}/`, { headers })
        ),
        ...toCreate.map((img) =>
          api.post(`/admin/products/${slug}/images/`, {
            image: img.image,
            alt_text: img.alt_text || '',
            order: gallery_images.findIndex(g => g === img),
          }, { headers })
        ),
      ])

      return res
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-product', slug] })
      router.push('/products')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, lang) || t('حدث خطأ', 'An error occurred')),
  })

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!product) return <div className="text-center py-16 text-on-surface-variant">{t('المنتج غير موجود', 'Product not found')}</div>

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
    video_url: product.video_url || '',
    gallery_images: (product.images || []).map((img: GalleryImage) => ({
      id: img.id,
      image: img.image,
      alt_text: img.alt_text || '',
      order: img.order,
    })),
    specs: product.specs || [],
    search_keywords: product.search_keywords || '',
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('تعديل المنتج', 'Edit Product')}</h1>
      </div>
      <ProductForm
        defaultValues={defaultValues}
        onSubmit={(data) => mutate(data)}
        loading={isPending}
        submitLabel={t('حفظ التغييرات', 'Save Changes')}
      />
    </div>
  )
}
