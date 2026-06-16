from rest_framework import serializers
from apps.products.serializers import ProductListSerializer
from .models import StockMovement


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name_ar', read_only=True)
    product_detail = ProductListSerializer(source='product', read_only=True)
    movement_type_display = serializers.CharField(source='get_movement_type_display', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = StockMovement
        fields = ['id', 'product', 'product_name', 'product_detail', 'movement_type',
                  'movement_type_display', 'quantity', 'reference_note',
                  'created_by', 'created_by_name', 'created_at']
        read_only_fields = ['id', 'created_by', 'created_at']


class StockAdjustSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    movement_type = serializers.ChoiceField(choices=StockMovement.MOVEMENT_TYPE_CHOICES)
    quantity = serializers.IntegerField(min_value=1)
    reference_note = serializers.CharField(required=False, allow_blank=True)
