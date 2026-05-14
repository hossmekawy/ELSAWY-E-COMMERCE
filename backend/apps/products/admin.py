from django.contrib import admin
from .models import Category, Brand, Product, ProductImage, ProductSpec


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ['image', 'alt_text', 'order']


class ProductSpecInline(admin.TabularInline):
    model = ProductSpec
    extra = 1
    fields = ['key_ar', 'key_en', 'value_ar', 'value_en', 'order']


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name_ar', 'name_en', 'slug', 'parent', 'is_active', 'order']
    list_filter = ['is_active', 'parent']
    search_fields = ['name_ar', 'name_en', 'slug']
    prepopulated_fields = {'slug': ('name_en',)}
    ordering = ['order', 'name_ar']


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'is_active']
    list_filter = ['is_active']
    search_fields = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name_ar', 'sku', 'category', 'brand', 'price', 'sale_price', 'stock', 'is_active', 'is_featured', 'is_new_arrival']
    list_filter = ['category', 'brand', 'is_active', 'is_featured', 'is_new_arrival', 'created_at']
    search_fields = ['name_ar', 'name_en', 'sku', 'description_ar']
    prepopulated_fields = {'slug': ('name_en',)}
    list_editable = ['is_active', 'is_featured', 'is_new_arrival']
    inlines = [ProductImageInline, ProductSpecInline]
    readonly_fields = ['created_at', 'updated_at']
    fieldsets = (
        ('معلومات أساسية', {'fields': ('name_ar', 'name_en', 'slug', 'sku', 'category', 'brand')}),
        ('الوصف', {'fields': ('description_ar', 'description_en')}),
        ('التسعير والمخزون', {'fields': ('price', 'sale_price', 'stock')}),
        ('الصورة الرئيسية', {'fields': ('main_image',)}),
        ('الحالة', {'fields': ('is_active', 'is_featured', 'is_new_arrival')}),
        ('التواريخ', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
    )
