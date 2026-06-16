from rest_framework import serializers
from apps.products.serializers import ProductListSerializer
from .models import Cart, CartItem, Order, OrderItem, ShippingZone


class ShippingZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingZone
        fields = ['id', 'country', 'state', 'price', 'estimated_days', 'is_active']


class CartItemSerializer(serializers.ModelSerializer):
    product_detail = ProductListSerializer(source='product', read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'product_detail', 'quantity', 'subtotal']


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'items', 'total']

    def get_total(self, obj):
        return sum(item.subtotal for item in obj.items.all())


class AddToCartSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, default=1)


class UpdateCartItemSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1)


class ApplyCouponSerializer(serializers.Serializer):
    code = serializers.CharField()


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name_ar', read_only=True)
    product_image = serializers.ImageField(source='product.main_image', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'product_image',
                  'quantity', 'unit_price', 'total_price']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'status', 'status_display', 'payment_method', 'payment_method_display',
            'full_name', 'phone', 'email', 'country', 'address', 'city', 'governorate',
            'subtotal', 'shipping_fee', 'discount_amount', 'total',
            'coupon', 'notes', 'items', 'created_at',
        ]
        read_only_fields = ['id', 'subtotal', 'discount_amount', 'total', 'created_at']


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class PlaceOrderSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=300)
    phone = serializers.CharField(max_length=20)
    email = serializers.EmailField(required=False, allow_blank=True, default='')
    country = serializers.CharField(max_length=100, default='Egypt')
    address = serializers.CharField()
    city = serializers.CharField(max_length=100)
    governorate = serializers.CharField(max_length=100)
    shipping_zone_id = serializers.IntegerField(required=False, allow_null=True)
    payment_method = serializers.ChoiceField(
        choices=['cash_on_delivery', 'instapay', 'vodafone_cash', 'bank_transfer', 'other'],
        default='cash_on_delivery'
    )
    notes = serializers.CharField(required=False, allow_blank=True)
    coupon_code = serializers.CharField(required=False, allow_blank=True)
    shipping_fee = serializers.DecimalField(max_digits=10, decimal_places=2, default=0)
    items = OrderItemInputSerializer(many=True)


class OrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']


# ─── Admin Serializers ────────────────────────────────────────────────────────

class AdminOrderListSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'full_name', 'phone', 'email', 'total', 'subtotal',
            'shipping_fee', 'discount_amount', 'status', 'status_display',
            'payment_method', 'payment_method_display', 'governorate', 'city',
            'created_at', 'updated_at',
        ]


class AdminOrderItemReadSerializer(serializers.ModelSerializer):
    product_name = serializers.SerializerMethodField()
    product_name_en = serializers.SerializerMethodField()
    product_image = serializers.SerializerMethodField()
    product_stock = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            'id', 'product', 'product_name', 'product_name_en',
            'product_image', 'product_stock',
            'quantity', 'unit_price', 'total_price',
        ]

    def get_product_name(self, obj):
        return obj.product.name_ar if obj.product else '[محذوف]'

    def get_product_name_en(self, obj):
        return obj.product.name_en if obj.product else '[Deleted]'

    def get_product_image(self, obj):
        return obj.product.main_image if obj.product else ''

    def get_product_stock(self, obj):
        return obj.product.stock if obj.product else 0


class AdminOrderReadSerializer(serializers.ModelSerializer):
    items = AdminOrderItemReadSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    coupon_code = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'status', 'status_display', 'payment_method', 'payment_method_display',
            'full_name', 'phone', 'email', 'country', 'address', 'city', 'governorate',
            'shipping_zone', 'shipping_fee', 'subtotal', 'discount_amount', 'total',
            'coupon', 'coupon_code', 'notes', 'items', 'created_at', 'updated_at',
        ]

    def get_coupon_code(self, obj):
        return obj.coupon.code if obj.coupon else None


class AdminOrderItemWriteSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False, allow_null=True)
    product_id = serializers.IntegerField(allow_null=True, required=False)
    quantity = serializers.IntegerField(min_value=1)
    unit_price = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, allow_null=True)

    def validate_product_id(self, value):
        if value is None:
            return value
        from apps.products.models import Product
        if not Product.objects.filter(pk=value).exists():
            raise serializers.ValidationError('المنتج غير موجود')
        return value


class AdminOrderWriteSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=300, required=False)
    phone = serializers.CharField(max_length=20, required=False)
    email = serializers.EmailField(required=False, allow_blank=True, default='')
    country = serializers.CharField(max_length=100, required=False, default='Egypt')
    address = serializers.CharField(required=False)
    city = serializers.CharField(max_length=100, required=False)
    governorate = serializers.CharField(max_length=100, required=False)
    shipping_zone_id = serializers.IntegerField(required=False, allow_null=True)
    shipping_fee = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)
    payment_method = serializers.ChoiceField(
        choices=['cash_on_delivery', 'instapay', 'vodafone_cash', 'bank_transfer', 'other'],
        required=False, default='cash_on_delivery'
    )
    status = serializers.ChoiceField(
        choices=['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
        required=False
    )
    notes = serializers.CharField(required=False, allow_blank=True, default='')
    coupon_code = serializers.CharField(required=False, allow_blank=True, default='')
    discount_amount = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)
    items = AdminOrderItemWriteSerializer(many=True, required=False)

    def validate_items(self, value):
        if value is not None and len(value) == 0:
            raise serializers.ValidationError('يجب أن يحتوي الطلب على عنصر واحد على الأقل')
        return value
