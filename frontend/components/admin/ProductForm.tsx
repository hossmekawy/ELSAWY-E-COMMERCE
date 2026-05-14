'use client'
import { useForm, useFieldArray } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import CloudinaryUploadZone from '@/components/admin/CloudinaryUploadZone'

export interface ProductFormData {
  name_ar: string
  name_en: string
  description_ar: string
  description_en: string
  category: number | ''
  brand: number | ''
  sku: string
  price: number
  sale_price: number | ''
  stock: number
  is_active: boolean
  is_featured: boolean
  is_new_arrival: boolean
  main_image: string | null
  specs: { key_ar: string; key_en: string; value_ar: string; value_en: string }[]
}

interface Props {
  defaultValues?: Partial<ProductFormData>
  onSubmit: (data: ProductFormData) => void
  loading?: boolean
  submitLabel?: string
}

export default function ProductForm({ defaultValues, onSubmit, loading, submitLabel }: Props) {
  const { t } = useLanguage()

  const { data: categories } = useQuery({
    queryKey: ['categories-select'],
    queryFn: () => api.get('/categories/').then((r) => r.data?.results || r.data || []),
  })

  const { data: brands } = useQuery({
    queryKey: ['brands-select'],
    queryFn: () => api.get('/brands/').then((r) => r.data?.results || r.data || []),
  })

  const { register, handleSubmit, control, setValue, watch, formState: { errors } } = useForm<ProductFormData>({
    defaultValues: {
      name_ar: '',
      name_en: '',
      description_ar: '',
      description_en: '',
      category: '',
      brand: '',
      sku: '',
      price: 0,
      sale_price: '',
      stock: 0,
      is_active: true,
      is_featured: false,
      is_new_arrival: false,
      main_image: null,
      specs: [],
      ...defaultValues,
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'specs' })

  const mainImage = watch('main_image')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Basic info */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h3 className="font-bold text-gray-900">{t('المعلومات الأساسية', 'Basic Information')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <Input label={t('الاسم بالعربية', 'Name (Arabic)')} required error={errors.name_ar?.message}
            {...register('name_ar', { required: 'مطلوب' })} />
          <Input label={t('الاسم بالإنجليزية', 'Name (English)')} required error={errors.name_en?.message}
            {...register('name_en', { required: 'Required' })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('الوصف بالعربية', 'Description (Arabic)')}</label>
            <textarea rows={4} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              {...register('description_ar')} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('الوصف بالإنجليزية', 'Description (English)')}</label>
            <textarea rows={4} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              {...register('description_en')} />
          </div>
        </div>
      </div>

      {/* Category, brand, SKU */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h3 className="font-bold text-gray-900">{t('التصنيف والبراند', 'Category & Brand')}</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('الفئة', 'Category')} *</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              {...register('category', { required: true })}>
              <option value="">{t('اختر فئة', 'Select category')}</option>
              {(categories || []).map((c: { id: number; name_ar: string }) => (
                <option key={c.id} value={c.id}>{c.name_ar}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('البراند', 'Brand')}</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              {...register('brand')}>
              <option value="">{t('بدون براند', 'No brand')}</option>
              {(brands || []).map((b: { id: number; name: string }) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <Input label="SKU" required error={errors.sku?.message}
            {...register('sku', { required: 'مطلوب' })} />
        </div>
      </div>

      {/* Pricing & stock */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h3 className="font-bold text-gray-900">{t('السعر والمخزون', 'Price & Stock')}</h3>
        <div className="grid grid-cols-3 gap-4">
          <Input label={t('السعر الأصلي', 'Price')} type="number" required error={errors.price?.message}
            {...register('price', { required: true, min: 0, valueAsNumber: true })} />
          <Input label={t('سعر التخفيض', 'Sale Price')} type="number"
            {...register('sale_price', { min: 0, valueAsNumber: true, setValueAs: (v) => v === '' ? null : Number(v) })} />
          <Input label={t('الكمية المتاحة', 'Stock')} type="number" required
            {...register('stock', { required: true, min: 0, valueAsNumber: true })} />
        </div>
      </div>

      {/* Image */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-bold text-gray-900 mb-4">{t('الصورة الرئيسية', 'Main Image')}</h3>
        <CloudinaryUploadZone
          value={mainImage}
          onChange={(url) => setValue('main_image', url)}
        />
      </div>

      {/* Specs */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900">{t('المواصفات', 'Specifications')}</h3>
          <button
            type="button"
            onClick={() => append({ key_ar: '', key_en: '', value_ar: '', value_en: '' })}
            className="text-sm text-primary hover:underline"
          >
            + {t('إضافة مواصفة', 'Add Spec')}
          </button>
        </div>
        <div className="space-y-3">
          {fields.map((field, i) => (
            <div key={field.id} className="grid grid-cols-4 gap-3 items-end">
              <Input label={i === 0 ? t('الخاصية (عربي)', 'Key (AR)') : ''} placeholder="الخاصية"
                {...register(`specs.${i}.key_ar`)} />
              <Input label={i === 0 ? t('الخاصية (إنجليزي)', 'Key (EN)') : ''} placeholder="Key"
                {...register(`specs.${i}.key_en`)} />
              <Input label={i === 0 ? t('القيمة (عربي)', 'Value (AR)') : ''} placeholder="القيمة"
                {...register(`specs.${i}.value_ar`)} />
              <div className="flex gap-2 items-end">
                <Input label={i === 0 ? t('القيمة (إنجليزي)', 'Value (EN)') : ''} placeholder="Value"
                  {...register(`specs.${i}.value_en`)} />
                <button type="button" onClick={() => remove(i)} className="text-red-400 hover:text-red-600 pb-0.5 flex-shrink-0">×</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Flags */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-bold text-gray-900 mb-4">{t('الإعدادات', 'Settings')}</h3>
        <div className="flex flex-wrap gap-6">
          {[
            { name: 'is_active', label: t('نشط', 'Active') },
            { name: 'is_featured', label: t('مميز', 'Featured') },
            { name: 'is_new_arrival', label: t('وصل حديثاً', 'New Arrival') },
          ].map((flag) => (
            <label key={flag.name} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 accent-primary" {...register(flag.name as keyof ProductFormData)} />
              <span className="text-sm text-gray-700">{flag.label}</span>
            </label>
          ))}
        </div>
      </div>

      <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
        {submitLabel || t('حفظ', 'Save')}
      </Button>
    </form>
  )
}
