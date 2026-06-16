from django.contrib import admin
from .models import PageView, ProductView, CartEvent


@admin.register(PageView)
class PageViewAdmin(admin.ModelAdmin):
    list_display = ('page_url', 'page_type', 'device_type', 'source', 'ip_address', 'timestamp')
    list_filter = ('page_type', 'device_type', 'source')
    readonly_fields = ('timestamp',)
    date_hierarchy = 'timestamp'


@admin.register(ProductView)
class ProductViewAdmin(admin.ModelAdmin):
    list_display = ('product_name', 'device_type', 'ip_address', 'timestamp')
    list_filter = ('device_type',)
    readonly_fields = ('timestamp',)
    date_hierarchy = 'timestamp'


@admin.register(CartEvent)
class CartEventAdmin(admin.ModelAdmin):
    list_display = ('event_type', 'product_name', 'cart_value', 'ip_address', 'timestamp')
    list_filter = ('event_type',)
    readonly_fields = ('timestamp',)
    date_hierarchy = 'timestamp'
