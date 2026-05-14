from django.contrib import admin
from .models import SparePart


@admin.register(SparePart)
class SparePartAdmin(admin.ModelAdmin):
    list_display = ['name_ar', 'sku', 'brand', 'price', 'stock', 'is_active']
    list_filter = ['brand', 'is_active']
    search_fields = ['name_ar', 'name_en', 'sku']
    list_editable = ['is_active']
    filter_horizontal = ['compatible_products']
