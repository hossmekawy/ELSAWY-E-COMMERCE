'use client'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'

export function useProducts(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: async () => {
      const res = await api.get('/products/', { params })
      return res.data
    },
  })
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const res = await api.get(`/products/${slug}/`)
      return res.data
    },
    enabled: !!slug,
  })
}

export function useFeaturedProducts() {
  return useQuery({
    queryKey: ['products', 'featured'],
    queryFn: async () => {
      const res = await api.get('/products/featured/')
      return res.data
    },
  })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories/')
      return res.data
    },
  })
}

export function useBanners(position?: string) {
  return useQuery({
    queryKey: ['banners', position],
    queryFn: async () => {
      const res = await api.get('/cms/banners/', { params: position ? { position } : {} })
      return res.data
    },
  })
}
