from django.contrib import admin
from .models import Banner, StaticPage, SiteSettings, Popup, Location, SocialMedia, ContactMessage, AboutPagePhoto


@admin.register(Popup)
class PopupAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'priority', 'trigger_type', 'trigger_delay', 'show_timer', 'starts_at', 'ends_at']
    list_filter = ['is_active', 'background_type', 'trigger_type', 'show_timer']
    list_editable = ['is_active', 'priority']
    search_fields = ['name', 'title_ar', 'title_en']
    readonly_fields = ['created_at']
    fieldsets = (
        ('معلومات عامة', {
            'fields': ('name', 'is_active', 'priority', 'starts_at', 'ends_at', 'created_at'),
        }),
        ('المحتوى', {
            'fields': ('title_ar', 'title_en', 'subtitle_ar', 'subtitle_en', 'image'),
        }),
        ('الخلفية', {
            'fields': ('background_type', 'bg_color', 'bg_gradient', 'bg_image', 'text_color'),
        }),
        ('العداد التنازلي', {
            'fields': ('show_timer', 'timer_ends_at', 'timer_label_ar', 'timer_label_en'),
        }),
        ('الأزرار', {
            'fields': ('buttons',),
        }),
        ('الإطلاق والاستهداف', {
            'fields': ('trigger_type', 'trigger_delay', 'show_on_pages', 'show_once_per_session'),
        }),
    )


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = ['title_ar', 'title_en', 'position', 'is_active', 'order', 'starts_at', 'ends_at']
    list_filter = ['position', 'is_active']
    search_fields = ['title_ar', 'title_en']
    list_editable = ['is_active', 'order']


@admin.register(StaticPage)
class StaticPageAdmin(admin.ModelAdmin):
    list_display = ['slug', 'title_ar', 'title_en', 'updated_at']
    search_fields = ['slug', 'title_ar', 'title_en']
    readonly_fields = ['updated_at']


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    list_display = ['phone', 'email', 'whatsapp']
    fieldsets = (
        ('معلومات التواصل', {
            'fields': ('phone', 'whatsapp', 'email', 'address_ar', 'address_en'),
        }),
        ('روابط التواصل الاجتماعي', {
            'fields': ('facebook_url', 'instagram_url', 'youtube_url', 'tiktok_url'),
        }),
        ('تذييل الصفحة', {
            'fields': ('footer_desc_ar', 'footer_desc_en'),
        }),
        ('إحصائيات', {
            'fields': ('stat_years', 'stat_clients', 'stat_products', 'stat_branches'),
        }),
    )


@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    list_display = ['name_ar', 'name_en', 'phone', 'is_active', 'order']
    list_editable = ['is_active', 'order']
    search_fields = ['name_ar', 'name_en', 'address_ar']
    ordering = ['order', 'id']


@admin.register(SocialMedia)
class SocialMediaAdmin(admin.ModelAdmin):
    list_display = ['platform', 'url', 'is_active', 'order']
    list_editable = ['is_active', 'order']
    ordering = ['order', 'id']


@admin.register(AboutPagePhoto)
class AboutPagePhotoAdmin(admin.ModelAdmin):
    list_display = ['id', 'caption_ar', 'order', 'is_active', 'created_at']
    list_editable = ['order', 'is_active']
    search_fields = ['caption_ar', 'caption_en']
    ordering = ['order', 'id']


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'phone', 'status', 'created_at']
    list_filter = ['status']
    list_editable = ['status']
    search_fields = ['name', 'email', 'phone', 'message']
    readonly_fields = ['created_at', 'ip_address']
    ordering = ['-created_at']
