from rest_framework import serializers
from .models import Coupon


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ['id', 'code', 'discount_type', 'discount_value', 'min_order_value',
                  'max_uses', 'used_count', 'is_active', 'valid_from', 'valid_until']
        read_only_fields = ['id', 'used_count']
