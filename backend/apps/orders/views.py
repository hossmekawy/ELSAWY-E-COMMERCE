from decimal import Decimal
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.products.models import Product
from apps.promotions.models import Coupon
from .models import Cart, CartItem, Order, OrderItem
from .serializers import (
    CartSerializer, AddToCartSerializer, UpdateCartItemSerializer,
    ApplyCouponSerializer, OrderSerializer, PlaceOrderSerializer, OrderStatusSerializer
)


def get_or_create_cart(request):
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user, defaults={'session_key': ''})
    else:
        session_key = request.session.session_key or request.session.create()
        cart, _ = Cart.objects.get_or_create(session_key=session_key, user=None)
    return cart


class CartView(APIView):
    def get(self, request):
        cart = get_or_create_cart(request)
        return Response(CartSerializer(cart).data)


class AddToCartView(APIView):
    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_or_create_cart(request)
        try:
            product = Product.objects.get(pk=serializer.validated_data['product_id'], is_active=True)
        except Product.DoesNotExist:
            return Response({'detail': 'المنتج غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        item, created = CartItem.objects.get_or_create(cart=cart, product=product)
        if not created:
            item.quantity += serializer.validated_data['quantity']
        else:
            item.quantity = serializer.validated_data['quantity']
        item.save()
        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)


class UpdateCartItemView(APIView):
    def patch(self, request, item_id):
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_or_create_cart(request)
        try:
            item = CartItem.objects.get(pk=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({'detail': 'العنصر غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        item.quantity = serializer.validated_data['quantity']
        item.save()
        return Response(CartSerializer(cart).data)


class RemoveCartItemView(APIView):
    def delete(self, request, item_id):
        cart = get_or_create_cart(request)
        CartItem.objects.filter(pk=item_id, cart=cart).delete()
        return Response(CartSerializer(cart).data)


class ApplyCouponView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ApplyCouponSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_or_create_cart(request)
        cart_total = sum(item.subtotal for item in cart.items.all())
        try:
            coupon = Coupon.objects.get(code=serializer.validated_data['code'])
        except Coupon.DoesNotExist:
            return Response({'detail': 'الكوبون غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        if not coupon.is_valid(cart_total):
            return Response({'detail': 'الكوبون غير صالح أو منتهي الصلاحية'}, status=status.HTTP_400_BAD_REQUEST)
        if coupon.discount_type == 'percentage':
            discount = cart_total * (coupon.discount_value / 100)
        else:
            discount = coupon.discount_value
        return Response({
            'coupon_id': coupon.id,
            'code': coupon.code,
            'discount_amount': discount,
            'cart_total': cart_total,
            'final_total': cart_total - discount,
        })


class PlaceOrderView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PlaceOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        cart = get_or_create_cart(request)
        if not cart.items.exists():
            return Response({'detail': 'السلة فارغة'}, status=status.HTTP_400_BAD_REQUEST)

        subtotal = sum(item.subtotal for item in cart.items.all())
        discount = Decimal('0')
        coupon_obj = None

        if data.get('coupon_code'):
            try:
                coupon_obj = Coupon.objects.get(code=data['coupon_code'])
                if coupon_obj.is_valid(subtotal):
                    if coupon_obj.discount_type == 'percentage':
                        discount = subtotal * (coupon_obj.discount_value / 100)
                    else:
                        discount = coupon_obj.discount_value
                    coupon_obj.used_count += 1
                    coupon_obj.save()
            except Coupon.DoesNotExist:
                pass

        shipping = data.get('shipping_fee', Decimal('0'))
        total = subtotal + shipping - discount

        order = Order.objects.create(
            user=request.user,
            full_name=data['full_name'],
            phone=data['phone'],
            address=data['address'],
            city=data['city'],
            governorate=data['governorate'],
            notes=data.get('notes', ''),
            subtotal=subtotal,
            shipping_fee=shipping,
            discount_amount=discount,
            total=total,
            coupon=coupon_obj,
        )

        for item in cart.items.all():
            OrderItem.objects.create(
                order=order,
                product=item.product,
                quantity=item.quantity,
                unit_price=item.product.effective_price,
                total_price=item.subtotal,
            )

        cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class MyOrdersView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items')


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)


# Admin
class AdminOrderListView(generics.ListAPIView):
    queryset = Order.objects.all().prefetch_related('items').select_related('user', 'coupon')
    serializer_class = OrderSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ['status', 'user']
    search_fields = ['full_name', 'phone', 'id']
    ordering_fields = ['created_at', 'total']


class AdminOrderDetailView(generics.RetrieveUpdateAPIView):
    queryset = Order.objects.all()
    permission_classes = [IsAdminUser]

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return OrderStatusSerializer
        return OrderSerializer


class AdminOrderStatusView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        try:
            order = Order.objects.get(pk=pk)
        except Order.DoesNotExist:
            return Response({'detail': 'الطلب غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        serializer = OrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(OrderSerializer(order).data)
