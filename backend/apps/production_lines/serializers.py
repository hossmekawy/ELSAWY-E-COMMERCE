from rest_framework import serializers
from .models import ProductionLine, ProductionLineMachine
from apps.products.serializers import ProductListSerializer


class ProductionLineMachineReadSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)

    class Meta:
        model = ProductionLineMachine
        fields = ['id', 'order', 'stage', 'role_ar', 'role_en', 'product']


class ProductionLineMachineWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductionLineMachine
        fields = ['id', 'product', 'role_ar', 'role_en', 'stage', 'order']


class ProductionLineListSerializer(serializers.ModelSerializer):
    machine_count = serializers.SerializerMethodField()

    def get_machine_count(self, obj):
        return obj.machines.count()

    class Meta:
        model = ProductionLine
        fields = ['id', 'name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'cover_image', 'is_published', 'order', 'machine_count']


class ProductionLineDetailSerializer(serializers.ModelSerializer):
    machines = ProductionLineMachineReadSerializer(many=True, read_only=True)

    class Meta:
        model = ProductionLine
        fields = ['id', 'name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'cover_image', 'is_published', 'order', 'machines', 'created_at']


class ProductionLineWriteSerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    cover_image = serializers.URLField(required=False, allow_blank=True, default='')

    class Meta:
        model = ProductionLine
        fields = ['id', 'name_ar', 'name_en', 'slug', 'description_ar', 'description_en',
                  'cover_image', 'is_published', 'order']

    def create(self, validated_data):
        if 'cover_image' in validated_data and validated_data['cover_image'] is None:
            validated_data['cover_image'] = ''
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = instance.slug
        if 'cover_image' in validated_data and validated_data['cover_image'] is None:
            validated_data['cover_image'] = ''
        return super().update(instance, validated_data)
