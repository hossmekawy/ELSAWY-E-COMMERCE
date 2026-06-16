'use client'
import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Input from '@/components/shared/Input'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import CloudinaryUploadZone from '@/components/admin/CloudinaryUploadZone'
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

interface Category {
  id: number
  name_ar: string
  name_en: string
  slug: string
  image?: string
  parent: number | null
  is_active: boolean
  order: number
}

export default function AdminCategoriesPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState({ name_ar: '', name_en: '', image: null as string | null })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api.get('/admin/categories/', { headers }).then((r) => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const categories: Category[] = useMemo(() => data || [], [data])

  // Build a flat, ordered tree: root categories followed by their children, indented
  const orderedRows = useMemo(() => {
    const byParent = new Map<number | null, Category[]>()
    for (const cat of categories) {
      const key = cat.parent ?? null
      if (!byParent.has(key)) byParent.set(key, [])
      byParent.get(key)!.push(cat)
    }
    byParent.forEach((list) => {
      list.sort((a, b) => a.order - b.order || a.name_ar.localeCompare(b.name_ar))
    })
    const rows: { cat: Category; depth: number }[] = []
    const walk = (parentId: number | null, depth: number) => {
      for (const cat of byParent.get(parentId) || []) {
        rows.push({ cat, depth })
        walk(cat.id, depth + 1)
      }
    }
    walk(null, 0)
    return rows
  }, [categories])

  const reorder = useMutation({
    mutationFn: async (updates: { id: number; order: number }[]) => {
      await Promise.all(updates.map((u) => api.patch(`/admin/categories/${u.id}/`, { order: u.order }, { headers })))
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      qc.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  function move(cat: Category, direction: 'up' | 'down') {
    const siblings = categories
      .filter((c) => (c.parent ?? null) === (cat.parent ?? null))
      .sort((a, b) => a.order - b.order || a.name_ar.localeCompare(b.name_ar))

    const idx = siblings.findIndex((c) => c.id === cat.id)
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= siblings.length) return

    // Swap positions, then re-number the whole sibling group sequentially
    ;[siblings[idx], siblings[targetIdx]] = [siblings[targetIdx], siblings[idx]]
    const updates = siblings.map((c, i) => ({ id: c.id, order: i }))
    reorder.mutate(updates)
  }

  const save = useMutation({
    mutationFn: () => editing
      ? api.patch(`/admin/categories/${editing.id}/`, form, { headers })
      : api.post('/admin/categories/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      qc.invalidateQueries({ queryKey: ['categories'] })
      setOpen(false)
      setEditing(null)
      setForm({ name_ar: '', name_en: '', image: null })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/categories/${id}/`, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحذف', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      qc.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setForm({ name_ar: cat.name_ar, name_en: cat.name_en, image: cat.image || null })
    setOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('الفئات', 'Categories')}</h1>
        <button
          onClick={() => { setEditing(null); setForm({ name_ar: '', name_en: '', image: null }); setOpen(true) }}
          className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90">
          + {t('فئة جديدة', 'New Category')}
        </button>
      </div>

      <p className="text-sm text-on-surface-variant -mt-3">
        {t('استخدم الأسهم لترتيب الفئات كما تريد ظهورها في الصفحة الرئيسية.', 'Use the arrows to set the order in which categories appear on the landing page.')}
      </p>

      <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-low">
              <tr>
                <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الترتيب', 'Order')}</th>
                <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الاسم', 'Name')}</th>
                <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">Slug</th>
                <th className="px-5 py-3 border-b border-outline-variant"></th>
              </tr>
            </thead>
            <tbody>
              {orderedRows.map(({ cat, depth }) => {
                const siblings = categories.filter((c) => (c.parent ?? null) === (cat.parent ?? null))
                const sortedSiblings = [...siblings].sort((a, b) => a.order - b.order || a.name_ar.localeCompare(b.name_ar))
                const siblingIdx = sortedSiblings.findIndex((c) => c.id === cat.id)
                return (
                  <tr key={cat.id} className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex gap-1.5">
                        <button onClick={() => move(cat, 'up')} disabled={siblingIdx === 0 || reorder.isPending}
                          className="w-7 h-7 flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-low disabled:opacity-30 transition-colors">
                          <ArrowUpIcon className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => move(cat, 'down')} disabled={siblingIdx === sortedSiblings.length - 1 || reorder.isPending}
                          className="w-7 h-7 flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-low disabled:opacity-30 transition-colors">
                          <ArrowDownIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-medium text-on-surface" style={{ paddingInlineStart: `${1.25 + depth * 1.5}rem` }}>
                      {depth > 0 && <span className="text-on-surface-variant me-1">└</span>}
                      {cat.name_ar} / {cat.name_en}
                    </td>
                    <td className="px-5 py-3 font-mono text-on-surface-variant">{cat.slug}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-3">
                        <button onClick={() => openEdit(cat)} className="text-primary text-sm hover:underline font-medium">{t('تعديل', 'Edit')}</button>
                        <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm delete?'))) del.mutate(cat.id) }} className="text-red-500 text-sm hover:underline">{t('حذف', 'Delete')}</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!orderedRows.length && (
                <tr><td colSpan={4} className="px-5 py-12 text-center text-on-surface-variant">{t('لا توجد فئات', 'No categories')}</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={editing ? t('تعديل الفئة', 'Edit Category') : t('فئة جديدة', 'New Category')}>
        <div className="space-y-4">
          <Input label={t('الاسم بالعربية', 'Name (Arabic)')} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
          <Input label={t('الاسم بالإنجليزية', 'Name (English)')} value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          <CloudinaryUploadZone label={t('الصورة', 'Image')} value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
          <Button variant="primary" fullWidth onClick={() => save.mutate()} loading={save.isPending}>
            {t('حفظ', 'Save')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
