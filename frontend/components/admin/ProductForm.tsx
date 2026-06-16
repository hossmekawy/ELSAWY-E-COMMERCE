'use client'
import { useForm, useFieldArray } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { useState, useCallback, useRef, KeyboardEvent } from 'react'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import CloudinaryUploadZone from '@/components/admin/CloudinaryUploadZone'
import CloudinaryVideoUpload from '@/components/admin/CloudinaryVideoUpload'

export interface GalleryImage {
  id?: number
  image: string
  alt_text: string
  order: number
}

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
  video_url: string
  gallery_images: GalleryImage[]
  specs: { key_ar: string; key_en: string; value_ar: string; value_en: string }[]
  search_keywords: string
}

interface Props {
  defaultValues?: Partial<ProductFormData>
  onSubmit: (data: ProductFormData) => void
  loading?: boolean
  submitLabel?: string
}

async function uploadToCloudinary(file: File, folder = 'elsawy/gallery'): Promise<string | null> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  if (!cloudName || !preset || cloudName === 'placeholder') return null
  const fd = new FormData()
  fd.append('file', file)
  fd.append('upload_preset', preset)
  fd.append('folder', folder)
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: fd,
    })
    const data = await res.json()
    return data.error ? null : (data.secure_url as string)
  } catch {
    return null
  }
}

export default function ProductForm({ defaultValues, onSubmit, loading, submitLabel }: Props) {
  const { t } = useLanguage()
  const [videoUploading, setVideoUploading] = useState(false)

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
      video_url: '',
      gallery_images: [],
      specs: [],
      search_keywords: '',
      ...defaultValues,
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'specs' })

  // ── Gallery state (managed outside RHF since uploads are async) ──
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(
    defaultValues?.gallery_images || []
  )
  const [galleryUploading, setGalleryUploading] = useState(false)
  const [galleryError, setGalleryError] = useState<string | null>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  const handleGalleryFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setGalleryUploading(true)
    setGalleryError(null)
    const results = await Promise.all(files.map(f => uploadToCloudinary(f)))
    const failed = results.filter(r => !r).length
    if (failed > 0) setGalleryError(t(`فشل رفع ${failed} صورة`, `${failed} image(s) failed to upload`))
    setGalleryImages(prev => {
      const newImgs = results
        .filter((url): url is string => !!url)
        .map((url, i) => ({ image: url, alt_text: '', order: prev.length + i }))
      return [...prev, ...newImgs]
    })
    setGalleryUploading(false)
    // Reset input so same file can be re-selected if needed
    if (galleryInputRef.current) galleryInputRef.current.value = ''
  }, [t])

  const handleGalleryRemove = (idx: number) => {
    setGalleryImages(prev =>
      prev.filter((_, i) => i !== idx).map((img, i) => ({ ...img, order: i }))
    )
  }

  // ── Tag chip state ──
  const [tagInput, setTagInput] = useState('')
  const keywordsValue = watch('search_keywords')
  const tags = keywordsValue ? keywordsValue.split(',').map((k: string) => k.trim()).filter(Boolean) : []

  function addTag(raw: string) {
    const keyword = raw.trim()
    if (!keyword || tags.includes(keyword)) { setTagInput(''); return }
    setValue('search_keywords', [...tags, keyword].join(', '))
    setTagInput('')
  }

  function removeTag(index: number) {
    const updated = tags.filter((_: string, i: number) => i !== index)
    setValue('search_keywords', updated.join(', '))
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(tagInput)
    } else if (e.key === 'Backspace' && tagInput === '' && tags.length > 0) {
      removeTag(tags.length - 1)
    }
  }

  const mainImage = watch('main_image')

  // Merge gallery into the submitted data
  const internalSubmit = handleSubmit((rhfData) => {
    onSubmit({ ...rhfData, gallery_images: galleryImages })
  })

  return (
    <form onSubmit={internalSubmit} className="space-y-6">

      {/* Basic info */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5 space-y-4">
        <h3 className="text-lg font-bold text-on-surface mb-4">{t('المعلومات الأساسية', 'Basic Information')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <Input label={t('الاسم بالعربية', 'Name (Arabic)')} required error={errors.name_ar?.message}
            {...register('name_ar', { required: 'مطلوب' })} />
          <Input label={t('الاسم بالإنجليزية', 'Name (English)')} required error={errors.name_en?.message}
            {...register('name_en', { required: 'Required' })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('الوصف بالعربية', 'Description (Arabic)')}</label>
            <textarea rows={4} className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none"
              {...register('description_ar')} />
          </div>
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('الوصف بالإنجليزية', 'Description (English)')}</label>
            <textarea rows={4} className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none"
              {...register('description_en')} />
          </div>
        </div>
      </div>

      {/* Category, brand, SKU */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5 space-y-4">
        <h3 className="text-lg font-bold text-on-surface mb-4">{t('التصنيف والبراند', 'Category & Brand')}</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('الفئة', 'Category')} *</label>
            <select className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none"
              {...register('category', { required: true })}>
              <option value="">{t('اختر فئة', 'Select category')}</option>
              {(categories || []).map((c: { id: number; name_ar: string }) => (
                <option key={c.id} value={c.id}>{c.name_ar}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('البراند', 'Brand')}</label>
            <select className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none"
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
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5 space-y-4">
        <h3 className="text-lg font-bold text-on-surface mb-4">{t('السعر والمخزون', 'Price & Stock')}</h3>
        <div className="grid grid-cols-3 gap-4">
          <Input label={t('السعر الأصلي', 'Price')} type="number" required error={errors.price?.message}
            {...register('price', { required: true, min: 0, valueAsNumber: true })} />
          <Input label={t('سعر التخفيض', 'Sale Price')} type="number"
            {...register('sale_price', { min: 0, valueAsNumber: true, setValueAs: (v) => v === '' ? null : Number(v) })} />
          <Input label={t('الكمية المتاحة', 'Stock')} type="number" required
            {...register('stock', { required: true, min: 0, valueAsNumber: true })} />
        </div>
      </div>

      {/* Main Image */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <h3 className="text-lg font-bold text-on-surface mb-4">{t('الصورة الرئيسية', 'Main Image')}</h3>
        <CloudinaryUploadZone
          value={mainImage}
          onChange={(url) => setValue('main_image', url)}
        />
      </div>

      {/* Gallery Images */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-bold text-on-surface">{t('صور إضافية', 'Gallery Images')}</h3>
          <span className="text-xs text-on-surface-variant">{t('اختياري – تظهر في تأثير التمرير', 'Optional – shown in hover slider')}</span>
        </div>
        <p className="text-xs text-on-surface-variant mb-4">
          {t('يمكنك رفع حتى 8 صور إضافية. تُعرض تلقائياً كشريط تمرير عند التحويم على المنتج.', 'Up to 8 extra images. They appear as an auto-sliding carousel on card hover.')}
        </p>

        <div className="flex flex-wrap gap-3 items-start">
          {/* Existing / newly added thumbnails */}
          {galleryImages.map((img, idx) => (
            <div key={idx} className="relative group/thumb">
              <div className="w-24 h-24 rounded-lg overflow-hidden border border-outline-variant bg-surface-low relative">
                <Image
                  src={img.image}
                  alt={img.alt_text || `Gallery ${idx + 1}`}
                  fill
                  className="object-contain p-1"
                  unoptimized
                />
                <div className="absolute bottom-0 inset-x-0 text-center text-[10px] text-on-surface-variant/60 bg-surface/70 py-0.5 leading-none">
                  #{idx + 1}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleGalleryRemove(idx)}
                className="absolute -top-2 -end-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 shadow opacity-0 group-hover/thumb:opacity-100 transition-opacity"
                aria-label={t('حذف الصورة', 'Remove image')}
              >×</button>
            </div>
          ))}

          {/* Add image button */}
          {galleryImages.length < 8 && (
            <label className={`w-24 h-24 rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors ${
              galleryUploading
                ? 'border-primary/40 bg-primary/5 cursor-not-allowed'
                : 'border-outline-variant hover:border-primary hover:bg-surface-low'
            }`}>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={galleryUploading}
                onChange={handleGalleryFileChange}
              />
              {galleryUploading ? (
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <svg className="w-7 h-7 text-outline-variant mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-[10px] text-on-surface-variant text-center leading-tight px-1">
                    {t('أضف صورة', 'Add image')}
                  </span>
                </>
              )}
            </label>
          )}
        </div>

        {galleryError && (
          <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {galleryError}
          </p>
        )}
      </div>

      {/* Video */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <h3 className="text-lg font-bold text-on-surface mb-1">{t('فيديو المنتج', 'Product Video')}</h3>
        <p className="text-xs text-on-surface-variant mb-4">
          {t('ارفع ملف فيديو أو الصق رابط YouTube / Vimeo – يُعرض في صفحة تفاصيل المنتج', 'Upload a video file or paste a YouTube / Vimeo link – shown on the product detail page')}
        </p>
        <CloudinaryVideoUpload
          value={watch('video_url') || null}
          onChange={(url) => setValue('video_url', url || '')}
          onUploadingChange={setVideoUploading}
          folder="elsawy/videos"
        />
      </div>

      {/* Specs */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-on-surface">{t('المواصفات', 'Specifications')}</h3>
          <button
            type="button"
            onClick={() => append({ key_ar: '', key_en: '', value_ar: '', value_en: '' })}
            className="text-sm text-primary hover:text-primary/80 font-medium"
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
                <button type="button" onClick={() => remove(i)}
                  className="text-red-400 hover:text-red-600 pb-0.5 flex-shrink-0 text-lg leading-none">×</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search Keywords */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <h3 className="text-lg font-bold text-on-surface mb-1">{t('كلمات البحث', 'Search Keywords')}</h3>
        <p className="text-xs text-on-surface-variant mb-4">{t('اضغط Enter أو فاصلة لإضافة كلمة', 'Press Enter or comma to add a keyword')}</p>
        <input type="hidden" {...register('search_keywords')} />
        <div className="flex flex-wrap gap-2 min-h-[42px] border border-outline-variant rounded px-3 py-2 bg-white focus-within:ring-2 focus-within:ring-primary cursor-text"
          onClick={() => document.getElementById('tag-input')?.focus()}>
          {tags.map((tag: string, i: number) => (
            <span key={i} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full">
              {tag}
              <button type="button" onClick={(e) => { e.stopPropagation(); removeTag(i) }}
                className="text-primary/60 hover:text-primary leading-none">&times;</button>
            </span>
          ))}
          <input
            id="tag-input"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            onBlur={() => { if (tagInput.trim()) addTag(tagInput) }}
            placeholder={tags.length === 0 ? t('مثال: قطعة غيار، ديزل، بوش', 'e.g. spare part, diesel, bosch') : ''}
            className="flex-1 min-w-[140px] text-sm outline-none bg-transparent placeholder:text-on-surface-variant/40"
          />
        </div>
      </div>

      {/* Flags */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <h3 className="text-lg font-bold text-on-surface mb-4">{t('الإعدادات', 'Settings')}</h3>
        <div className="flex flex-wrap gap-6">
          {[
            { name: 'is_active', label: t('نشط', 'Active') },
            { name: 'is_featured', label: t('مميز', 'Featured') },
            { name: 'is_new_arrival', label: t('وصل حديثاً', 'New Arrival') },
          ].map((flag) => (
            <label key={flag.name} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 accent-primary" {...register(flag.name as keyof ProductFormData)} />
              <span className="text-sm text-on-surface">{flag.label}</span>
            </label>
          ))}
        </div>
      </div>

      {videoUploading && (
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center">
          {t('يرجى الانتظار حتى ينتهي رفع الفيديو...', 'Please wait for the video upload to finish...')}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" fullWidth loading={loading} disabled={loading || videoUploading}>
        {submitLabel || t('حفظ', 'Save')}
      </Button>
    </form>
  )
}
