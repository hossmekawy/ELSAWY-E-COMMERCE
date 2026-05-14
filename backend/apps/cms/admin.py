from django.contrib import admin
from .models import Banner, StaticPage


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = ['title', 'position', 'is_active', 'order', 'starts_at', 'ends_at']
    list_filter = ['position', 'is_active']
    search_fields = ['title']
    list_editable = ['is_active', 'order']


@admin.register(StaticPage)
class StaticPageAdmin(admin.ModelAdmin):
    list_display = ['slug', 'title_ar', 'title_en', 'updated_at']
    search_fields = ['slug', 'title_ar', 'title_en']
    readonly_fields = ['updated_at']
