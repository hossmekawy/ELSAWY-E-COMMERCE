from rest_framework import serializers
from .models import Banner, StaticPage, SiteSettings, Popup, Location, SocialMedia, ContactMessage, AboutPagePhoto


class PopupSerializer(serializers.ModelSerializer):
    class Meta:
        model = Popup
        fields = [
            'id', 'name', 'is_active', 'priority', 'starts_at', 'ends_at', 'created_at',
            'title_ar', 'title_en', 'subtitle_ar', 'subtitle_en',
            'image',
            'background_type', 'bg_color', 'bg_gradient', 'bg_image', 'text_color',
            'show_timer', 'timer_ends_at', 'timer_label_ar', 'timer_label_en',
            'buttons',
            'trigger_type', 'trigger_delay', 'show_on_pages', 'show_once_per_session',
            'coupon_code',
        ]


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = ['id', 'title_ar', 'title_en', 'subtitle_ar', 'subtitle_en',
                  'cta_text_ar', 'cta_text_en', 'image', 'mobile_image',
                  'link_url', 'position', 'is_active', 'order', 'starts_at', 'ends_at']


class StaticPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = StaticPage
        fields = ['slug', 'title_ar', 'title_en', 'content_ar', 'content_en', 'hero_image', 'images', 'updated_at']


class SiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = [
            'announcement_ar', 'announcement_en',
            'phone', 'whatsapp', 'email',
            'address_ar', 'address_en',
            'facebook_url', 'instagram_url', 'youtube_url', 'tiktok_url',
            'footer_desc_ar', 'footer_desc_en',
            'working_hours_ar', 'working_hours_en',
            'stat_years', 'stat_clients', 'stat_products', 'stat_branches',
            'site_name_ar', 'site_name_en',
            'seo_title_ar', 'seo_title_en',
            'seo_description_ar', 'seo_description_en',
            'seo_keywords_ar', 'seo_keywords_en',
            'og_image', 'logo', 'favicon',
            'meta_pixel_id', 'meta_pixel_enabled',
            'meta_pixel_track_leads', 'meta_pixel_track_purchases',
            'google_analytics_id', 'google_analytics_enabled',
            'invoice_company_name_ar', 'invoice_company_name_en',
            'invoice_commercial_reg', 'invoice_tax_number',
            'invoice_phone1', 'invoice_phone2', 'invoice_email',
            'invoice_address_ar', 'invoice_address_en',
            'invoice_facebook_name',
            'invoice_return_policy_ar', 'invoice_return_policy_en',
            'invoice_footer_note_ar', 'invoice_footer_note_en',
        ]


class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = ['id', 'name_ar', 'name_en', 'address_ar', 'address_en',
                  'phone', 'working_hours_ar', 'working_hours_en',
                  'map_url', 'is_active', 'order']


class SocialMediaSerializer(serializers.ModelSerializer):
    platform_label = serializers.CharField(source='get_platform_display', read_only=True)

    class Meta:
        model = SocialMedia
        fields = ['id', 'platform', 'platform_label', 'url', 'is_active', 'order']


class AboutPagePhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = AboutPagePhoto
        fields = ['id', 'image', 'caption_ar', 'caption_en', 'order', 'is_active', 'created_at']


class ContactMessageCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'phone', 'message']


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'phone', 'message', 'status', 'created_at', 'ip_address']
        read_only_fields = ['id', 'created_at', 'ip_address']
