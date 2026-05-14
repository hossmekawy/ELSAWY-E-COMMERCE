from rest_framework import serializers
from .models import Banner, StaticPage


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = ['id', 'title', 'image', 'link_url', 'position',
                  'is_active', 'order', 'starts_at', 'ends_at']


class StaticPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = StaticPage
        fields = ['slug', 'title_ar', 'title_en', 'content_ar', 'content_en', 'updated_at']
