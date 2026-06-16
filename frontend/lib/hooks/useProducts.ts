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
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 30,
  })
}

export function useBestSellers(limit = 6) {
  return useQuery({
    queryKey: ['products', 'best-sellers', limit],
    queryFn: async () => {
      const res = await api.get('/products/best-sellers/', { params: { limit } })
      return Array.isArray(res.data) ? res.data : (res.data?.results ?? [])
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  })
}

export function useNewArrivals() {
  return useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: async () => {
      const res = await api.get('/products/new-arrivals/')
      return Array.isArray(res.data) ? res.data : (res.data?.results ?? [])
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  })
}

export function useCategoryProducts(slug: string) {
  return useQuery({
    queryKey: ['category-products', slug],
    queryFn: async () => {
      const res = await api.get(`/categories/${slug}/products/`)
      return Array.isArray(res.data) ? res.data : (res.data?.results ?? [])
    },
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  })
}

export function useSpecialOffers() {
  return useQuery({
    queryKey: ['products', 'special-offers'],
    queryFn: async () => {
      const res = await api.get('/products/special-offers/')
      return res.data
    },
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 30,
  })
}

export function useRelatedProducts(slug: string) {
  return useQuery({
    queryKey: ['products', 'related', slug],
    queryFn: async () => {
      const res = await api.get(`/products/${slug}/related/`)
      return res.data
    },
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories/')
      return res.data
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useSiteSettings() {
  return useQuery({
    queryKey: ['site-settings'],
    queryFn: () => api.get('/cms/settings/').then(r => r.data),
    staleTime: 1000 * 60 * 10,
  })
}

export function useBanners(position?: string) {
  return useQuery({
    queryKey: ['banners', position],
    queryFn: async () => {
      const res = await api.get('/cms/banners/', { params: position ? { position } : {} })
      return res.data
    },
    staleTime: 1000 * 60 * 5,  // treat as fresh for 5 minutes → no re-fetch on revisit
    gcTime:    1000 * 60 * 30, // keep in memory for 30 minutes
  })
}

export function usePopups() {
  return useQuery({
    queryKey: ['popups'],
    queryFn: () => api.get('/cms/popups/').then(r => r.data?.results || r.data || []),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  })
}

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const res = await api.get('/brands/')
      return res.data
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: () => api.get('/cms/locations/').then(r => r.data?.results || r.data || []),
    staleTime: 1000 * 60 * 10,
  })
}

export function useSocialMedia() {
  return useQuery({
    queryKey: ['social-media'],
    queryFn: () => api.get('/cms/socials/').then(r => r.data?.results || r.data || []),
    staleTime: 1000 * 60 * 10,
  })
}
