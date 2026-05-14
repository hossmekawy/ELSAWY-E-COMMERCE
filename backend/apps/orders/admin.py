from django.contrib import admin
from .models import Cart, CartItem, Order, OrderItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0
    readonly_fields = ['product', 'quantity']


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['product', 'quantity', 'unit_price', 'total_price']


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'session_key', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username', 'session_key']
    inlines = [CartItemInline]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'full_name', 'phone', 'city', 'status', 'total', 'created_at']
    list_filter = ['status', 'created_at', 'governorate']
    search_fields = ['full_name', 'phone', 'id']
    list_editable = ['status']
    readonly_fields = ['created_at', 'updated_at', 'subtotal', 'discount_amount', 'total']
    inlines = [OrderItemInline]
    ordering = ['-created_at']
