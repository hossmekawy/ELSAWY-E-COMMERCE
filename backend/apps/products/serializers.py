from rest_framework import serializers
from .models import Category, Brand, Product, ProductImage, ProductSpec


class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name_ar', 'name_en', 'slug', 'parent', 'image',
                  'is_active', 'order', 'children']

    def get_children(self, obj):
        if obj.children.exists():
            return CategorySerializer(obj.children.filter(is_active=True), many=True).data
        return []


class CategoryListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name_ar', 'name_en', 'slug', 'image', 'order']


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'logo', 'description', 'is_active']


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'alt_text', 'order']


class ProductSpecSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSpec
        fields = ['id', 'key_ar', 'key_en', 'value_ar', 'value_en', 'order']


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name_ar', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True)
    effective_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'name_ar', 'name_en', 'slug', 'category', 'category_name',
                  'brand', 'brand_name', 'sku', 'price', 'sale_price', 'effective_price',
                  'stock', 'is_active', 'is_featured', 'is_new_arrival', 'main_image',
                  'created_at']


class ProductDetailSerializer(serializers.ModelSerializer):
    category = CategoryListSerializer(read_only=True)
    brand = BrandSerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    specs = ProductSpecSerializer(many=True, read_only=True)
    effective_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'category', 'brand', 'sku', 'price', 'sale_price', 'effective_price',
                  'stock', 'is_active', 'is_featured', 'is_new_arrival',
                  'main_image', 'images', 'specs', 'created_at']


class ProductWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'category', 'brand', 'sku', 'price', 'sale_price',
                  'stock', 'is_active', 'is_featured', 'is_new_arrival', 'main_image']
