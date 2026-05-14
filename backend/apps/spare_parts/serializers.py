from rest_framework import serializers
from .models import SparePart


class SparePartSerializer(serializers.ModelSerializer):
    brand_name = serializers.CharField(source='brand.name', read_only=True)
    compatible_products_names = serializers.SerializerMethodField()

    class Meta:
        model = SparePart
        fields = ['id', 'name_ar', 'name_en', 'sku', 'price', 'stock',
                  'compatible_products', 'compatible_products_names',
                  'brand', 'brand_name', 'image',
                  'description_ar', 'description_en', 'is_active']

    def get_compatible_products_names(self, obj):
        return [{'id': p.id, 'name_ar': p.name_ar, 'slug': p.slug}
                for p in obj.compatible_products.all()]
