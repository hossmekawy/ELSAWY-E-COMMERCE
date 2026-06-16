from rest_framework import serializers
from django.utils.text import slugify
import uuid
from .models import Category, Brand, Product, ProductImage, ProductSpec


class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()
    slug = serializers.SlugField(required=False, allow_blank=True)
    image = serializers.URLField(required=False, allow_blank=True, allow_null=True, default='')

    class Meta:
        model = Category
        fields = ['id', 'name_ar', 'name_en', 'slug', 'parent', 'image',
                  'is_active', 'order', 'children']

    def get_children(self, obj):
        # Use prefetched cache — never call .exists()/.filter() which bypass it
        children = [c for c in obj.children.all() if c.is_active]
        if children:
            return CategoryListSerializer(children, many=True).data
        return []

    def _unique_slug(self, base):
        slug = slugify(base, allow_unicode=False) or 'category'
        if not Category.objects.filter(slug=slug).exists():
            return slug
        return f'{slug}-{uuid.uuid4().hex[:6]}'

    def create(self, validated_data):
        if not validated_data.get('slug'):
            name = validated_data.get('name_en') or validated_data.get('name_ar', '')
            validated_data['slug'] = self._unique_slug(name)
        if 'image' in validated_data and validated_data['image'] is None:
            validated_data['image'] = ''
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = instance.slug
        if 'image' in validated_data and validated_data['image'] is None:
            validated_data['image'] = ''
        return super().update(instance, validated_data)


class CategoryListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name_ar', 'name_en', 'slug', 'image', 'order']


class BrandSerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    logo = serializers.URLField(required=False, allow_blank=True, default='')

    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'logo', 'description', 'is_active']

    def _unique_slug(self, base):
        slug = slugify(base, allow_unicode=False) or 'brand'
        if not Brand.objects.filter(slug=slug).exists():
            return slug
        return f'{slug}-{uuid.uuid4().hex[:6]}'

    def create(self, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = self._unique_slug(validated_data.get('name', ''))
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = instance.slug
        return super().update(instance, validated_data)


class ProductImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    def get_image(self, obj):
        url = obj.image
        if not url:
            return ''
        if url.startswith(('http://', 'https://')):
            return url
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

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
    images = serializers.SerializerMethodField()

    def get_images(self, obj):
        # Consume prefetch cache — slice in Python to avoid a second DB query
        imgs = list(obj.images.all())[:5]
        return [{'image': img.image, 'alt_text': img.alt_text} for img in imgs]

    class Meta:
        model = Product
        fields = ['id', 'name_ar', 'name_en', 'slug', 'category', 'category_name',
                  'brand', 'brand_name', 'sku', 'price', 'sale_price', 'effective_price',
                  'stock', 'is_active', 'is_featured', 'is_new_arrival', 'is_special_offer', 'main_image',
                  'images', 'created_at']


class ProductDetailSerializer(serializers.ModelSerializer):
    category = CategoryListSerializer(read_only=True)
    brand = BrandSerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    specs = ProductSpecSerializer(many=True, read_only=True)
    effective_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    main_image = serializers.SerializerMethodField()

    def get_main_image(self, obj):
        url = obj.main_image
        if not url:
            return ''
        if url.startswith(('http://', 'https://')):
            return url
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    class Meta:
        model = Product
        fields = ['id', 'name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'category', 'brand', 'sku', 'price', 'sale_price', 'effective_price',
                  'stock', 'is_active', 'is_featured', 'is_new_arrival', 'is_special_offer',
                  'main_image', 'video_url', 'images', 'specs', 'search_keywords', 'created_at']


class ProductWriteSerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    main_image = serializers.URLField(required=False, allow_blank=True, allow_null=True, default='')
    video_url = serializers.URLField(required=False, allow_blank=True, allow_null=True, default='')
    sale_price = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, allow_null=True)
    brand = serializers.PrimaryKeyRelatedField(
        queryset=__import__('apps.products.models', fromlist=['Brand']).Brand.objects.all(),
        required=False, allow_null=True
    )

    class Meta:
        model = Product
        fields = ['name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'category', 'brand', 'sku', 'price', 'sale_price',
                  'stock', 'is_active', 'is_featured', 'is_new_arrival', 'is_special_offer', 'main_image',
                  'video_url', 'search_keywords']

    def _unique_slug(self, base):
        slug = slugify(base, allow_unicode=False) or 'product'
        if not Product.objects.filter(slug=slug).exists():
            return slug
        return f'{slug}-{uuid.uuid4().hex[:6]}'

    def create(self, validated_data):
        if not validated_data.get('slug'):
            name = validated_data.get('name_en') or validated_data.get('name_ar', '')
            validated_data['slug'] = self._unique_slug(name)
        if 'main_image' in validated_data and validated_data['main_image'] is None:
            validated_data['main_image'] = ''
        if 'video_url' in validated_data and validated_data['video_url'] is None:
            validated_data['video_url'] = ''
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = instance.slug
        if 'main_image' in validated_data and validated_data['main_image'] is None:
            validated_data['main_image'] = ''
        if 'video_url' in validated_data and validated_data['video_url'] is None:
            validated_data['video_url'] = ''
        return super().update(instance, validated_data)
