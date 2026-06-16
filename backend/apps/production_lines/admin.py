from django.contrib import admin
from .models import ProductionLine, ProductionLineMachine


class ProductionLineMachineInline(admin.TabularInline):
    model = ProductionLineMachine
    extra = 1
    autocomplete_fields = ['product']


@admin.register(ProductionLine)
class ProductionLineAdmin(admin.ModelAdmin):
    list_display = ['name_ar', 'name_en', 'slug', 'is_published', 'order']
    list_editable = ['is_published', 'order']
    prepopulated_fields = {'slug': ('name_en',)}
    inlines = [ProductionLineMachineInline]


@admin.register(ProductionLineMachine)
class ProductionLineMachineAdmin(admin.ModelAdmin):
    list_display = ['production_line', 'product', 'stage', 'order']
    list_filter = ['stage', 'production_line']
