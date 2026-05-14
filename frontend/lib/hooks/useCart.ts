'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CartProduct {
  id: number
  name_ar: string
  name_en: string
  slug: string
  price: string
  sale_price: string | null
  main_image: string | null
  effective_price: string
}

export interface CartItem {
  id: number
  product: number
  product_detail: CartProduct
  quantity: number
  subtotal: string
}

interface CartState {
  items: CartItem[]
  coupon: { code: string; discount_amount: number } | null
  addItem: (product: CartProduct, quantity?: number) => void
  removeItem: (productId: number) => void
  updateQuantity: (productId: number, quantity: number) => void
  clearCart: () => void
  setCoupon: (coupon: { code: string; discount_amount: number } | null) => void
  getTotal: () => number
  getItemCount: () => number
}

let idCounter = 1

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      coupon: null,

      addItem: (product, quantity = 1) => {
        set((state) => {
          const existing = state.items.find((i) => i.product === product.id)
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product === product.id
                  ? { ...i, quantity: i.quantity + quantity }
                  : i
              ),
            }
          }
          const newItem: CartItem = {
            id: idCounter++,
            product: product.id,
            product_detail: product,
            quantity,
            subtotal: (parseFloat(product.effective_price) * quantity).toString(),
          }
          return { items: [...state.items, newItem] }
        })
      },

      removeItem: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.product !== productId) })),

      updateQuantity: (productId, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.product === productId ? { ...i, quantity } : i
          ),
        })),

      clearCart: () => set({ items: [], coupon: null }),

      setCoupon: (coupon) => set({ coupon }),

      getTotal: () => {
        const { items, coupon } = get()
        const subtotal = items.reduce(
          (sum, item) => sum + parseFloat(item.product_detail.effective_price) * item.quantity,
          0
        )
        return coupon ? subtotal - coupon.discount_amount : subtotal
      },

      getItemCount: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    { name: 'elsawy-cart' }
  )
)

export function useCart() {
  return useCartStore()
}
