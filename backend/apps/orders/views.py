from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.products.models import Product
from apps.promotions.models import Coupon
from apps.inventory.models import StockMovement
from .models import Cart, CartItem, Order, OrderItem, ShippingZone
from .serializers import (
    CartSerializer, AddToCartSerializer, UpdateCartItemSerializer,
    ApplyCouponSerializer, OrderSerializer, PlaceOrderSerializer, OrderStatusSerializer,
    ShippingZoneSerializer,
    AdminOrderListSerializer, AdminOrderReadSerializer, AdminOrderWriteSerializer,
)

# ── PDF / Notify imports (lazy-loaded to avoid startup overhead) ──────────────
import io
from datetime import timedelta


class ShippingZoneListView(generics.ListAPIView):
    queryset = ShippingZone.objects.filter(is_active=True)
    serializer_class = ShippingZoneSerializer
    permission_classes = [AllowAny]
    pagination_class = None


class AdminShippingZoneView(generics.ListCreateAPIView):
    queryset = ShippingZone.objects.all().order_by('country', 'state')
    serializer_class = ShippingZoneSerializer
    permission_classes = [IsAdminUser]
    pagination_class = None


class AdminShippingZoneDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = ShippingZone.objects.all()
    serializer_class = ShippingZoneSerializer
    permission_classes = [IsAdminUser]


class AdminShippingZoneBulkView(APIView):
    """
    POST /admin/shipping-zones/bulk/
    Body: { "zones": [ { country, state, price, estimated_days, is_active } ] }
    Upserts each zone (create or update) based on unique (country, state).
    Returns: { created, updated, errors: [{ row, error }] }
    """
    permission_classes = [IsAdminUser]

    def post(self, request):
        zones_data = request.data.get('zones', [])
        if not isinstance(zones_data, list) or len(zones_data) == 0:
            return Response({'detail': 'لا توجد بيانات للاستيراد'}, status=status.HTTP_400_BAD_REQUEST)

        created_count = 0
        updated_count = 0
        errors = []

        with transaction.atomic():
            for i, zone in enumerate(zones_data, start=1):
                country = str(zone.get('country') or '').strip()
                state   = str(zone.get('state') or '').strip()
                raw_price = zone.get('price', '')
                estimated_days = str(zone.get('estimated_days') or '').strip()
                is_active_raw  = zone.get('is_active', True)

                # Validate required fields
                if not country or not state:
                    errors.append({'row': i, 'error': 'البلد والمحافظة مطلوبان'})
                    continue

                # Validate price
                try:
                    price = Decimal(str(raw_price).strip())
                    if price < 0:
                        raise ValueError('negative')
                except (ValueError, TypeError, InvalidOperation):
                    errors.append({'row': i, 'error': f'سعر الشحن غير صالح: "{raw_price}"'})
                    continue

                # Parse is_active
                if isinstance(is_active_raw, bool):
                    is_active = is_active_raw
                elif isinstance(is_active_raw, (int, float)):
                    is_active = bool(is_active_raw)
                else:
                    is_active = str(is_active_raw).strip().lower() in ('yes', 'true', '1', 'نعم', 'y', 'active')

                try:
                    _, was_created = ShippingZone.objects.update_or_create(
                        country=country,
                        state=state,
                        defaults={
                            'price': price,
                            'estimated_days': estimated_days,
                            'is_active': is_active,
                        },
                    )
                    if was_created:
                        created_count += 1
                    else:
                        updated_count += 1
                except Exception as exc:
                    errors.append({'row': i, 'error': str(exc)})

        return Response({
            'created': created_count,
            'updated': updated_count,
            'errors': errors,
        })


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


class ValidateCouponView(APIView):
    """
    Public coupon validator — no authentication required.
    Called by the cart page to check a code before placing an order.
    POST body: { "code": "SAVE30", "order_total": 500 }
    """
    permission_classes = [AllowAny]

    def post(self, request):
        code = str(request.data.get('code', '')).strip().upper()
        try:
            order_total = Decimal(str(request.data.get('order_total', 0)))
        except (ValueError, TypeError, InvalidOperation):
            order_total = Decimal('0')

        if not code:
            return Response({'detail': 'يرجى إدخال كود الخصم'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            coupon = Coupon.objects.get(code=code)
        except Coupon.DoesNotExist:
            return Response({'detail': 'الكوبون غير موجود'}, status=status.HTTP_404_NOT_FOUND)

        if not coupon.is_active:
            return Response({'detail': 'الكوبون غير مفعّل'}, status=status.HTTP_400_BAD_REQUEST)

        from django.utils import timezone as tz
        now = tz.now()
        if coupon.valid_until and now > coupon.valid_until:
            return Response({'detail': 'انتهت صلاحية الكوبون'}, status=status.HTTP_400_BAD_REQUEST)
        if now < coupon.valid_from:
            return Response({'detail': 'الكوبون لم يبدأ بعد'}, status=status.HTTP_400_BAD_REQUEST)
        if coupon.max_uses > 0 and coupon.used_count >= coupon.max_uses:
            return Response({'detail': 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون'}, status=status.HTTP_400_BAD_REQUEST)
        if order_total < coupon.min_order_value:
            return Response(
                {'detail': f'الحد الأدنى للطلب هو {coupon.min_order_value} ج.م'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if coupon.discount_type == 'percentage':
            discount = order_total * (coupon.discount_value / 100)
        else:
            discount = coupon.discount_value

        return Response({
            'coupon_id': coupon.id,
            'code': coupon.code,
            'discount_type': coupon.discount_type,
            'discount_value': str(coupon.discount_value),
            'discount_amount': str(discount),
            'order_total': str(order_total),
            'final_total': str(order_total - discount),
        })


class PlaceOrderView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PlaceOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        items_data = data.get('items', [])
        if not items_data:
            return Response({'detail': 'السلة فارغة'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            product_ids = [i['product_id'] for i in items_data]
            # Lock rows to prevent concurrent stock depletion
            products = {
                p.pk: p for p in
                Product.objects.select_for_update().filter(pk__in=product_ids, is_active=True)
            }
            missing = [pid for pid in product_ids if pid not in products]
            if missing:
                return Response(
                    {'detail': f'المنتجات التالية غير متاحة: {missing}'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Validate stock for every item before touching anything
            for item in items_data:
                product = products[item['product_id']]
                if product.stock < item['quantity']:
                    return Response(
                        {'detail': f'المنتج "{product.name_ar}" غير متوفر بالكمية المطلوبة. المتوفر: {product.stock}'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            subtotal = Decimal('0')
            for item in items_data:
                subtotal += products[item['product_id']].effective_price * item['quantity']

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

            shipping_zone = None
            if data.get('shipping_zone_id'):
                try:
                    shipping_zone = ShippingZone.objects.get(pk=data['shipping_zone_id'])
                except ShippingZone.DoesNotExist:
                    pass

            shipping = shipping_zone.price if shipping_zone else data.get('shipping_fee', Decimal('0'))
            total = subtotal + shipping - discount

            order = Order.objects.create(
                user=request.user if request.user.is_authenticated else None,
                full_name=data['full_name'],
                phone=data['phone'],
                email=data.get('email', ''),
                country=data.get('country', 'Egypt'),
                address=data['address'],
                city=data['city'],
                governorate=data['governorate'],
                shipping_zone=shipping_zone,
                payment_method=data.get('payment_method', 'cash_on_delivery'),
                notes=data.get('notes', ''),
                subtotal=subtotal,
                shipping_fee=shipping,
                discount_amount=discount,
                total=total,
                coupon=coupon_obj,
            )

            movements = []
            for item in items_data:
                product = products[item['product_id']]
                unit_price = product.effective_price
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=item['quantity'],
                    unit_price=unit_price,
                    total_price=unit_price * item['quantity'],
                )
                product.stock -= item['quantity']
                product.save(update_fields=['stock'])
                movements.append(StockMovement(
                    product=product,
                    movement_type='out',
                    quantity=item['quantity'],
                    reference_note=f'طلب #{order.id}',
                ))
            StockMovement.objects.bulk_create(movements)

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
class AdminOrderListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUser]
    filterset_fields = ['status', 'payment_method', 'governorate']
    ordering_fields = ['created_at', 'total', 'id']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = Order.objects.all().select_related('user', 'coupon').prefetch_related('items__product')
        q = self.request.query_params.get('search', '').strip()
        if q:
            if q.isdigit():
                qs = qs.filter(
                    Q(id=int(q)) | Q(full_name__icontains=q) | Q(phone__icontains=q) | Q(email__icontains=q)
                )
            else:
                qs = qs.filter(
                    Q(full_name__icontains=q) | Q(phone__icontains=q) | Q(email__icontains=q)
                )
        # Manual filter support (payment_method, status, governorate via filterset_fields)
        return qs

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return AdminOrderWriteSerializer
        return AdminOrderListSerializer

    def create(self, request, *args, **kwargs):
        serializer = AdminOrderWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        items_data = data.get('items', [])
        if not items_data:
            return Response({'detail': 'يجب إضافة منتج واحد على الأقل'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            product_ids = [i['product_id'] for i in items_data]
            products = {
                p.pk: p for p in
                Product.objects.select_for_update().filter(pk__in=product_ids, is_active=True)
            }
            missing = [pid for pid in product_ids if pid not in products]
            if missing:
                return Response(
                    {'detail': f'المنتجات التالية غير متاحة: {missing}'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            for item in items_data:
                product = products[item['product_id']]
                if product.stock < item['quantity']:
                    return Response(
                        {'detail': f'المنتج "{product.name_ar}" غير متوفر بالكمية المطلوبة. المتوفر: {product.stock}'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            subtotal = Decimal('0')
            for item in items_data:
                price = item.get('unit_price') or products[item['product_id']].effective_price
                subtotal += price * item['quantity']

            discount = Decimal(str(data.get('discount_amount', 0) or 0))
            coupon_obj = None
            if data.get('coupon_code'):
                try:
                    coupon_obj = Coupon.objects.get(code=data['coupon_code'])
                except Coupon.DoesNotExist:
                    pass

            shipping_zone = None
            if data.get('shipping_zone_id'):
                try:
                    shipping_zone = ShippingZone.objects.get(pk=data['shipping_zone_id'])
                except ShippingZone.DoesNotExist:
                    pass

            shipping = shipping_zone.price if shipping_zone else Decimal(str(data.get('shipping_fee', 0) or 0))
            total = subtotal + shipping - discount

            order = Order.objects.create(
                full_name=data.get('full_name', ''),
                phone=data.get('phone', ''),
                email=data.get('email', ''),
                country=data.get('country', 'Egypt'),
                address=data.get('address', ''),
                city=data.get('city', ''),
                governorate=data.get('governorate', ''),
                shipping_zone=shipping_zone,
                payment_method=data.get('payment_method', 'cash_on_delivery'),
                status=data.get('status', 'pending'),
                notes=data.get('notes', ''),
                subtotal=subtotal,
                shipping_fee=shipping,
                discount_amount=discount,
                total=total,
                coupon=coupon_obj,
            )

            movements = []
            for item in items_data:
                product = products[item['product_id']]
                unit_price = item.get('unit_price') or product.effective_price
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=item['quantity'],
                    unit_price=unit_price,
                    total_price=unit_price * item['quantity'],
                )
                product.stock -= item['quantity']
                product.save(update_fields=['stock'])
                movements.append(StockMovement(
                    product=product,
                    movement_type='out',
                    quantity=item['quantity'],
                    reference_note=f'طلب #{order.id} - إنشاء إداري',
                ))
            StockMovement.objects.bulk_create(movements)

        return Response(AdminOrderReadSerializer(order).data, status=status.HTTP_201_CREATED)


def _deduct_order_stock(order):
    """Re-deduct stock when un-cancelling an order (cancelled → active)."""
    for item in order.items.select_related('product').all():
        if not item.product:
            continue
        item.product.stock = max(0, item.product.stock - item.quantity)
        item.product.save(update_fields=['stock'])
        StockMovement.objects.create(
            product=item.product,
            movement_type='out',
            quantity=item.quantity,
            reference_note=f'إعادة تفعيل طلب #{order.id}',
        )


def _restore_order_stock(order):
    """Restore stock for all items in an order that previously had stock deducted."""
    ref = f'طلب #{order.id}'
    movements = []
    for item in order.items.select_related('product').all():
        if not item.product:
            continue
        if StockMovement.objects.filter(
            product=item.product, movement_type='out',
        ).filter(Q(reference_note=ref) | Q(reference_note=f'{ref} - إنشاء إداري')).exists():
            item.product.stock += item.quantity
            item.product.save(update_fields=['stock'])
            movements.append(StockMovement(
                product=item.product,
                movement_type='in',
                quantity=item.quantity,
                reference_note=f'إلغاء طلب #{order.id}',
            ))
    if movements:
        StockMovement.objects.bulk_create(movements)


class AdminOrderDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        return Order.objects.prefetch_related('items__product').select_related('coupon', 'shipping_zone')

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return AdminOrderWriteSerializer
        return AdminOrderReadSerializer

    def partial_update(self, request, *args, **kwargs):
        order = self.get_object()
        serializer = AdminOrderWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        old_status = order.status
        items_reconciled = False

        with transaction.atomic():
            # ── Update scalar fields ────────────────────────────────────────
            simple_fields = ['full_name', 'phone', 'email', 'country', 'address',
                             'city', 'governorate', 'payment_method', 'status', 'notes']
            for field in simple_fields:
                if field in data:
                    setattr(order, field, data[field])

            if 'shipping_fee' in data:
                order.shipping_fee = Decimal(str(data['shipping_fee']))

            if 'discount_amount' in data:
                order.discount_amount = Decimal(str(data['discount_amount']))

            if 'shipping_zone_id' in data:
                if data['shipping_zone_id']:
                    try:
                        order.shipping_zone = ShippingZone.objects.get(pk=data['shipping_zone_id'])
                        order.shipping_fee = order.shipping_zone.price
                    except ShippingZone.DoesNotExist:
                        pass
                else:
                    order.shipping_zone = None

            # ── Coupon update ───────────────────────────────────────────────
            if 'coupon_code' in data:
                if data['coupon_code']:
                    try:
                        order.coupon = Coupon.objects.get(code=data['coupon_code'])
                    except Coupon.DoesNotExist:
                        pass
                else:
                    order.coupon = None

            # ── Items reconciliation ────────────────────────────────────────
            if 'items' in data and data['items'] is not None:
                items_reconciled = True
                payload_items = data['items']
                existing_items = {item.id: item for item in order.items.select_for_update().select_related('product').all()}
                payload_ids = {item['id'] for item in payload_items if item.get('id')}

                # Delete items NOT in payload → restore stock
                for item_id, existing_item in existing_items.items():
                    if item_id not in payload_ids:
                        if existing_item.product:
                            existing_item.product.stock += existing_item.quantity
                            existing_item.product.save(update_fields=['stock'])
                            StockMovement.objects.create(
                                product=existing_item.product,
                                movement_type='in',
                                quantity=existing_item.quantity,
                                reference_note=f'تعديل طلب #{order.id} - حذف منتج',
                            )
                        existing_item.delete()

                for item_data in payload_items:
                    item_id = item_data.get('id')
                    if not item_data.get('product_id'):
                        continue
                    try:
                        product = Product.objects.select_for_update().get(pk=item_data['product_id'])
                    except Product.DoesNotExist:
                        continue

                    unit_price = item_data.get('unit_price') or product.effective_price

                    if item_id and item_id in existing_items:
                        # Update existing item
                        existing_item = existing_items[item_id]
                        old_qty = existing_item.quantity
                        new_qty = item_data['quantity']
                        delta = new_qty - old_qty

                        if delta != 0:
                            if delta > 0 and product.stock < delta:
                                return Response(
                                    {'detail': f'المنتج "{product.name_ar}" لا يوجد منه مخزون كافٍ. المتوفر: {product.stock}'},
                                    status=status.HTTP_400_BAD_REQUEST,
                                )
                            product.stock -= delta
                            product.save(update_fields=['stock'])
                            movement_type = 'out' if delta > 0 else 'in'
                            StockMovement.objects.create(
                                product=product,
                                movement_type=movement_type,
                                quantity=abs(delta),
                                reference_note=f'تعديل طلب #{order.id}',
                            )

                        existing_item.quantity = new_qty
                        existing_item.unit_price = unit_price
                        existing_item.total_price = unit_price * new_qty
                        existing_item.save()
                    else:
                        # New item — validate stock
                        if product.stock < item_data['quantity']:
                            return Response(
                                {'detail': f'المنتج "{product.name_ar}" غير متوفر بالكمية المطلوبة. المتوفر: {product.stock}'},
                                status=status.HTTP_400_BAD_REQUEST,
                            )
                        OrderItem.objects.create(
                            order=order,
                            product=product,
                            quantity=item_data['quantity'],
                            unit_price=unit_price,
                            total_price=unit_price * item_data['quantity'],
                        )
                        product.stock -= item_data['quantity']
                        product.save(update_fields=['stock'])
                        StockMovement.objects.create(
                            product=product,
                            movement_type='out',
                            quantity=item_data['quantity'],
                            reference_note=f'تعديل طلب #{order.id} - إضافة منتج',
                        )

                # Recalculate subtotal from fresh items
                order.refresh_from_db(fields=[])
                subtotal = sum(
                    item.unit_price * item.quantity
                    for item in order.items.all()
                )
                order.subtotal = subtotal

            # ── Recalculate total ───────────────────────────────────────────
            order.total = order.subtotal + order.shipping_fee - order.discount_amount
            order.save()

            # ── Status → cancelled: restore stock (only if items NOT already reconciled) ──
            if not items_reconciled and old_status != 'cancelled' and order.status == 'cancelled':
                _restore_order_stock(order)

            # ── Status: cancelled → active: re-deduct stock ──
            if not items_reconciled and old_status == 'cancelled' and order.status != 'cancelled':
                _deduct_order_stock(order)

        order.refresh_from_db()
        if old_status != 'confirmed' and order.status == 'confirmed':
            _auto_send_invoice_whatsapp(order)
        return Response(AdminOrderReadSerializer(order).data)

    def destroy(self, request, *args, **kwargs):
        order = self.get_object()
        with transaction.atomic():
            if order.status != 'cancelled':
                _restore_order_stock(order)
            order.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminOrderStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        today = timezone.now().date()
        qs = Order.objects.all()
        result = {s: qs.filter(status=s).count() for s, _ in Order.STATUS_CHOICES}
        result['total'] = qs.count()
        result['total_revenue'] = float(qs.aggregate(r=Sum('total'))['r'] or 0)
        result['today_count'] = qs.filter(created_at__date=today).count()
        result['today_revenue'] = float(
            qs.filter(created_at__date=today).aggregate(r=Sum('total'))['r'] or 0
        )
        return Response(result)


class AdminOrderProductSearchView(generics.ListAPIView):
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        from apps.products.models import Product
        q = self.request.query_params.get('q', '').strip()
        qs = Product.objects.filter(is_active=True, stock__gt=0)
        if q:
            qs = qs.filter(
                Q(name_ar__icontains=q) | Q(name_en__icontains=q) | Q(sku__icontains=q)
            )
        return qs[:20]

    def list(self, request, *args, **kwargs):
        from apps.products.serializers import ProductListSerializer
        qs = self.get_queryset()
        return Response(ProductListSerializer(qs, many=True).data)


class AdminOrderStatusView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        try:
            order = Order.objects.get(pk=pk)
        except Order.DoesNotExist:
            return Response({'detail': 'الطلب غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        old_status = order.status
        serializer = OrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            serializer.save()
            if old_status != 'cancelled' and order.status == 'cancelled':
                _restore_order_stock(order)
        return Response(OrderSerializer(order).data)


# ─────────────────────────────────────────────────────────────────────────────
# Invoice PDF
# ─────────────────────────────────────────────────────────────────────────────

def _ar(text: str) -> str:
    import arabic_reshaper
    from bidi.algorithm import get_display
    return get_display(arabic_reshaper.reshape(str(text)))


def _register_fonts():
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    try:
        pdfmetrics.getFont('NotoArabic')
    except Exception:
        pdfmetrics.registerFont(TTFont(
            'NotoArabic',
            '/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf',
        ))
    try:
        pdfmetrics.getFont('NotoArabicBold')
    except Exception:
        pdfmetrics.registerFont(TTFont(
            'NotoArabicBold',
            '/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf',
        ))


def _generate_invoice_pdf(order, lang: str = 'ar') -> bytes:
    """Generate a branded Elsawy invoice PDF from SiteSettings and return raw bytes."""
    import io
    import requests as _req
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.lib.utils import ImageReader

    # ── Load settings ─────────────────────────────────────────────────────────
    try:
        from apps.cms.models import SiteSettings
        _cfg = SiteSettings.objects.first()
    except Exception:
        _cfg = None

    def _s(field, fallback=''):
        return getattr(_cfg, field, fallback) or fallback

    is_ar = (lang == 'ar')
    _register_fonts()

    # ── Canvas ───────────────────────────────────────────────────────────────
    buf = io.BytesIO()
    W, H = A4          # 595 × 842 pts
    c = rl_canvas.Canvas(buf, pagesize=A4)

    M = 36             # page margin
    PW = W - 2 * M     # printable width

    # ── Color Palette ────────────────────────────────────────────────────────
    PRIMARY = colors.HexColor('#0F172A')       # Slate 900
    SECONDARY = colors.HexColor('#2563EB')     # Blue 600
    TEXT_DARK = colors.HexColor('#1E293B')     # Slate 800
    TEXT_MUTED = colors.HexColor('#64748B')    # Slate 500
    BG_LIGHT = colors.HexColor('#F8FAFC')      # Slate 50
    BG_ROW_ALT = colors.HexColor('#F1F5F9')    # Slate 100
    BORDER_COLOR = colors.HexColor('#E2E8F0')  # Slate 200
    WHITE = colors.white

    FR = 'NotoArabic'     if is_ar else 'Helvetica'
    FB = 'NotoArabicBold' if is_ar else 'Helvetica-Bold'

    def ar(s):
        return _ar(str(s)) if is_ar else str(s)

    def _tl(x, y, s, font=None, sz=9, col=TEXT_DARK):
        c.setFont(font or FR, sz)
        c.setFillColor(col)
        c.drawString(x, y, s)

    def _tr(x, y, s, font=None, sz=9, col=TEXT_DARK):
        c.setFont(font or FR, sz)
        c.setFillColor(col)
        c.drawRightString(x, y, s)

    def _tc(x, y, s, font=None, sz=9, col=TEXT_DARK):
        c.setFont(font or FR, sz)
        c.setFillColor(col)
        c.drawCentredString(x, y, s)

    def _line(x1, y1, x2, y2, col=BORDER_COLOR, lw=0.5):
        c.setStrokeColor(col)
        c.setLineWidth(lw)
        c.line(x1, y1, x2, y2)

    def _rect(x, y, w, h, fill=None, stroke=BORDER_COLOR, lw=0.5, radius=0):
        do_fill   = fill is not None
        do_stroke = stroke is not None
        if do_fill:
            c.setFillColor(fill)
        if do_stroke:
            c.setStrokeColor(stroke)
            c.setLineWidth(lw)
        if radius:
            c.roundRect(x, y, w, h, radius, fill=int(do_fill), stroke=int(do_stroke))
        else:
            c.rect(x, y, w, h, fill=int(do_fill), stroke=int(do_stroke))

    # ═════════════════════════════════════════════════════════════════════════
    # HEADER SECTION
    # ═════════════════════════════════════════════════════════════════════════
    header_top = H - 40
    header_h = 75
    header_bottom = header_top - header_h

    # Logo
    try:
        logo_url = _s('logo')
        if logo_url:
            _r = _req.get(logo_url, timeout=5)
            if _r.ok:
                _img = ImageReader(io.BytesIO(_r.content))
                logo_x = M if is_ar else (W - M - 72)
                c.drawImage(_img, logo_x, header_bottom + 5,
                            width=72, height=60,
                            preserveAspectRatio=True, mask='auto')
    except Exception:
        pass

    # Company name & details (on opposite side of logo)
    co_name = _s('invoice_company_name_ar' if is_ar else 'invoice_company_name_en',
                 'محمد الصاوي لماكينات الخياطة' if is_ar else 'Mohamed Elsawy Sewing Machines')
    tagline = _s('site_name_ar' if is_ar else 'site_name_en', '')
    cr = _s('invoice_commercial_reg', '0.1.961175')
    tn = _s('invoice_tax_number', '63-.234-686')

    if is_ar:
        cr_line = f'س.ت: {cr}  |  ب.ض: {tn}'
        _tr(W - M, header_top - 15, ar(co_name), FB, 15, PRIMARY)
        if tagline and tagline != co_name:
            _tr(W - M, header_top - 32, ar(tagline), FR, 9, TEXT_MUTED)
            _tr(W - M, header_top - 47, ar(cr_line), FR, 8.5, TEXT_MUTED)
        else:
            _tr(W - M, header_top - 32, ar(cr_line), FR, 8.5, TEXT_MUTED)
    else:
        cr_line = f'CR: {cr}  |  TN: {tn}'
        _tl(M, header_top - 15, co_name, FB, 15, PRIMARY)
        if tagline and tagline != co_name:
            _tl(M, header_top - 32, tagline, FR, 9, TEXT_MUTED)
            _tl(M, header_top - 47, cr_line, FR, 8.5, TEXT_MUTED)
        else:
            _tl(M, header_top - 32, cr_line, FR, 8.5, TEXT_MUTED)

    # Header Divider
    _line(M, header_bottom, W - M, header_bottom, col=BORDER_COLOR, lw=0.8)

    # ═════════════════════════════════════════════════════════════════════════
    # CUSTOMER INFORMATION & INVOICE META CARD
    # ═════════════════════════════════════════════════════════════════════════
    card_y = header_bottom - 15
    card_h = 100
    card_bottom = card_y - card_h

    # Draw Card background
    _rect(M, card_bottom, PW, card_h, fill=BG_LIGHT, stroke=BORDER_COLOR, lw=0.5, radius=6)

    # Middle line divider
    mid_x = W / 2
    _line(mid_x, card_y - 12, mid_x, card_bottom + 12, BORDER_COLOR, 0.5)

    # Prepare customer details
    addr_str = (f'{order.address}، {order.city}، {order.governorate}'
                if is_ar else f'{order.address}, {order.city}, {order.governorate}')
    
    # Address wrapping logic
    if len(addr_str) > 50:
        split_idx = addr_str.find('،' if is_ar else ',', 35, 55)
        if split_idx == -1:
            split_idx = addr_str.find(' ', 35, 55)
        if split_idx != -1:
            addr_line1 = addr_str[:split_idx+1].strip()
            addr_line2 = addr_str[split_idx+1:].strip()
        else:
            addr_line1 = addr_str[:50]
            addr_line2 = addr_str[50:]
    else:
        addr_line1 = addr_str
        addr_line2 = ''

    phone_email = order.phone + (f'  |  {order.email}' if order.email else '')

    # Prepare meta values
    date_str = order.created_at.strftime('%Y-%m-%d')
    pm_map = {
        'cash_on_delivery': ('الدفع عند الاستلام', 'Cash on Delivery'),
        'instapay':         ('InstaPay',            'InstaPay'),
        'vodafone_cash':    ('فودافون كاش',         'Vodafone Cash'),
        'bank_transfer':    ('تحويل بنكي',          'Bank Transfer'),
        'other':            ('أخرى',                'Other'),
    }
    pm_ar_, pm_en_ = pm_map.get(order.payment_method, (order.payment_method, order.payment_method))
    pm_text = pm_ar_ if is_ar else pm_en_

    if is_ar:
        # Customer on Right, Meta on Left
        # Customer side
        _tr(W - M - 15, card_y - 15, ar('بيانات العميل:'), FB, 8.5, TEXT_MUTED)
        _tr(W - M - 15, card_y - 31, ar(order.full_name), FB, 10.5, PRIMARY)
        _tr(W - M - 15, card_y - 47, ar(phone_email), FR, 8.5, TEXT_DARK)
        _tr(W - M - 15, card_y - 63, ar(addr_line1), FR, 8.5, TEXT_DARK)
        if addr_line2:
            _tr(W - M - 15, card_y - 77, ar(addr_line2), FR, 8.5, TEXT_DARK)

        # Meta side
        _tl(M + 15, card_y - 15, ar('فاتورة مبيعات'), FB, 14, SECONDARY)
        _tl(M + 15, card_y - 34, ar(f'رقم الفاتورة: #{order.id}'), FB, 9, PRIMARY)
        _tl(M + 15, card_y - 50, ar(f'التاريخ: {date_str}'), FR, 9, TEXT_DARK)
        _tl(M + 15, card_y - 66, ar(f'طريقة الدفع: {pm_text}'), FR, 9, TEXT_DARK)
    else:
        # Customer on Left, Meta on Right
        # Customer side
        _tl(M + 15, card_y - 15, 'Bill To:', FB, 8.5, TEXT_MUTED)
        _tl(M + 15, card_y - 31, order.full_name, FB, 10.5, PRIMARY)
        _tl(M + 15, card_y - 47, phone_email, FR, 8.5, TEXT_DARK)
        _tl(M + 15, card_y - 63, addr_line1, FR, 8.5, TEXT_DARK)
        if addr_line2:
            _tl(M + 15, card_y - 77, addr_line2, FR, 8.5, TEXT_DARK)

        # Meta side
        _tr(W - M - 15, card_y - 15, 'Sales Invoice', FB, 14, SECONDARY)
        _tr(W - M - 15, card_y - 34, f'Invoice No: #{order.id}', FB, 9, PRIMARY)
        _tr(W - M - 15, card_y - 50, f'Date: {date_str}', FR, 9, TEXT_DARK)
        _tr(W - M - 15, card_y - 66, f'Payment: {pm_text}', FR, 9, TEXT_DARK)

    # ═════════════════════════════════════════════════════════════════════════
    # ITEMS TABLE
    # ═════════════════════════════════════════════════════════════════════════
    tbl_top = card_bottom - 15
    RH = 24  # Row Height

    # Columns widths: # (30) | Description (280) | Qty (45) | Unit Price (80) | Total (80)
    CW = [30, 280, 45, 80, 80]
    CX = [M, M + CW[0], M + CW[0] + CW[1], M + CW[0] + CW[1] + CW[2], M + CW[0] + CW[1] + CW[2] + CW[3]]

    # Table Header
    _rect(M, tbl_top - 22, PW, 22, fill=PRIMARY, stroke=None)
    
    if is_ar:
        hdrs = [ar('#'), ar('المنتج / الوصف'), ar('الكمية'), ar('سعر الوحدة'), ar('الإجمالي')]
    else:
        hdrs = ['#', 'Product / Description', 'Qty', 'Unit Price', 'Total']

    for i, hdr in enumerate(hdrs):
        if i == 0:
            _tc(CX[i] + CW[i] / 2, tbl_top - 14, hdr, FB, 8.5, WHITE)
        elif i == 1:
            if is_ar:
                _tr(CX[i] + CW[i] - 8, tbl_top - 14, hdr, FB, 8.5, WHITE)
            else:
                _tl(CX[i] + 8, tbl_top - 14, hdr, FB, 8.5, WHITE)
        elif i == 2:
            _tc(CX[i] + CW[i] / 2, tbl_top - 14, hdr, FB, 8.5, WHITE)
        elif i == 3:
            _tr(CX[i] + CW[i] - 8, tbl_top - 14, hdr, FB, 8.5, WHITE)
        elif i == 4:
            _tr(CX[i] + CW[i] - 8, tbl_top - 14, hdr, FB, 8.5, WHITE)

    # Data rows
    items = list(order.items.select_related('product').all())
    row_y = tbl_top - 22

    for ri, item in enumerate(items):
        ry = row_y - ri * RH
        row_fill = WHITE if ri % 2 == 0 else BG_ROW_ALT
        
        # Row bg
        _rect(M, ry - RH, PW, RH, fill=row_fill, stroke=None)
        # Row bottom line
        _line(M, ry - RH, W - M, ry - RH, col=BORDER_COLOR, lw=0.4)

        cy = ry - RH + 7

        if item.product:
            pname = item.product.name_ar if is_ar else (item.product.name_en or item.product.name_ar)
        else:
            pname = 'منتج محذوف' if is_ar else 'Deleted product'

        pname_display = pname[:50]

        # Col 0: Index
        _tc(CX[0] + CW[0] / 2, cy, ar(str(ri + 1)), FR, 8, TEXT_MUTED)

        # Col 1: Name
        if is_ar:
            _tr(CX[1] + CW[1] - 8, cy, ar(pname_display), FR, 8.5, TEXT_DARK)
        else:
            _tl(CX[1] + 8, cy, pname_display, FR, 8.5, TEXT_DARK)

        # Col 2: Qty
        _tc(CX[2] + CW[2] / 2, cy, ar(str(item.quantity)), FR, 9, TEXT_DARK)

        # Col 3: Unit Price
        unit_price_str = f'{float(item.unit_price):,.2f}'
        _tr(CX[3] + CW[3] - 8, cy, ar(unit_price_str) if is_ar else unit_price_str, FR, 9, TEXT_DARK)

        # Col 4: Total
        total_price_str = f'{float(item.total_price):,.2f}'
        _tr(CX[4] + CW[4] - 8, cy, ar(total_price_str) if is_ar else total_price_str, FB, 9.5, PRIMARY)

    table_bottom = row_y - len(items) * RH

    # Outer border around entire table
    _rect(M, table_bottom, PW, tbl_top - table_bottom, fill=None, stroke=PRIMARY, lw=0.8)

    # ═════════════════════════════════════════════════════════════════════════
    # TOTALS & POLICY SIDE-BY-SIDE SECTION
    # ═════════════════════════════════════════════════════════════════════════
    sec_y = table_bottom - 15

    # Define Totals Box boundaries
    if is_ar:
        tot_x1, tot_x2 = M, M + 200
        policy_x = W - M
    else:
        tot_x1, tot_x2 = W - M - 200, W - M
        policy_x = M

    # 1. Draw Policy Block
    policy_title = ar('سياسة الاستبدال والاسترجاع:') if is_ar else 'Return & Refund Policy:'
    if is_ar:
        _tr(policy_x, sec_y - 12, policy_title, FB, 9, PRIMARY)
    else:
        _tl(policy_x, sec_y - 12, policy_title, FB, 9, PRIMARY)

    raw_policy = _s('invoice_return_policy_ar' if is_ar else 'invoice_return_policy_en', '')
    py = sec_y - 26
    for line in raw_policy.split('\n')[:4]:
        line = line.strip()
        if not line:
            continue
        if is_ar:
            _tr(policy_x, py, ar(f'• {line}'), FR, 7.5, TEXT_MUTED)
        else:
            _tl(policy_x, py, f'• {line}', FR, 7.5, TEXT_MUTED)
        py -= 12

    # 2. Draw Totals Block
    tot_y = sec_y
    subtotal = float(order.subtotal)
    shipping = float(order.shipping_fee)
    discount = float(order.discount_amount)
    total = float(order.total)
    
    currency_str = ar('ج.م') if is_ar else 'EGP'
    
    totals_data = [
        (ar('المجموع الفرعي') if is_ar else 'Subtotal', f'{subtotal:,.2f} {currency_str}', False),
        (ar('الشحن') if is_ar else 'Shipping', f'{shipping:,.2f} {currency_str}', False),
    ]
    if discount > 0:
        totals_data.append((ar('الخصم') if is_ar else 'Discount', f'-{discount:,.2f} {currency_str}', False))
        
    totals_data.append((ar('الإجمالي المطلوب سداده') if is_ar else 'Total Amount Due', f'{total:,.2f} {currency_str}', True))
    
    for label, val, is_highlight in totals_data:
        if is_highlight:
            _rect(tot_x1, tot_y - 20, 200, 20, fill=SECONDARY, stroke=None, radius=3)
            if is_ar:
                _tr(tot_x2 - 6, tot_y - 14, label, FB, 9, WHITE)
                _tl(tot_x1 + 6, tot_y - 14, val, FB, 9, WHITE)
            else:
                _tl(tot_x1 + 6, tot_y - 14, label, FB, 9, WHITE)
                _tr(tot_x2 - 6, tot_y - 14, val, FB, 9, WHITE)
            tot_y -= 22
        else:
            _line(tot_x1, tot_y - 16, tot_x2, tot_y - 16, col=BORDER_COLOR, lw=0.4)
            if is_ar:
                _tr(tot_x2 - 4, tot_y - 11, label, FR, 8.5, TEXT_MUTED)
                _tl(tot_x1 + 4, tot_y - 11, val, FB, 8.5, TEXT_DARK)
            else:
                _tl(tot_x1 + 4, tot_y - 11, label, FR, 8.5, TEXT_MUTED)
                _tr(tot_x2 - 4, tot_y - 11, val, FB, 8.5, TEXT_DARK)
            tot_y -= 18

    # ═════════════════════════════════════════════════════════════════════════
    # FOOTER SECTION & CONTACT ROW
    # ═════════════════════════════════════════════════════════════════════════
    # Contact divider line
    _line(M, 90, W - M, 90, col=BORDER_COLOR, lw=0.8)

    ph1 = _s('invoice_phone1', '01019177121')
    ph2 = _s('invoice_phone2', '01040725730')
    inv_email = _s('invoice_email', 'mohamedelsawyco@gmail.com')
    inv_addr  = _s('invoice_address_ar' if is_ar else 'invoice_address_en', '')
    fb_name   = _s('invoice_facebook_name', '')
    phones    = f'{ph1}' + (f' / {ph2}' if ph2 else '')

    if is_ar:
        # Row 1 (y = 76)
        _tr(W - M - 10, 76, ar(f'الهاتف: {phones}'), FR, 8, TEXT_DARK)
        _tl(M + 10, 76, ar(f'البريد: {inv_email}'), FR, 8, TEXT_DARK)
        # Row 2 (y = 63)
        _tr(W - M - 10, 63, ar(f'فيسبوك: {fb_name}'), FR, 8, TEXT_DARK)
        # Row 3 (y = 50)
        _tc(W / 2, 50, ar(f'العنوان: {inv_addr}'), FR, 8, TEXT_MUTED)
    else:
        # Row 1 (y = 76)
        _tl(M + 10, 76, f'Phone: {phones}', FR, 8, TEXT_DARK)
        _tr(W - M - 10, 76, f'Email: {inv_email}', FR, 8, TEXT_DARK)
        # Row 2 (y = 63)
        _tl(M + 10, 63, f'Facebook: {fb_name}', FR, 8, TEXT_DARK)
        # Row 3 (y = 50)
        _tc(W / 2, 50, f'Address: {inv_addr}', FR, 8, TEXT_MUTED)

    # Thank you note
    note = _s('invoice_footer_note_ar' if is_ar else 'invoice_footer_note_en',
              'شكراً لتعاملكم معنا' if is_ar else 'Thank you for your business!')
    _tc(W / 2, 34, ar(note), FR, 8.5, SECONDARY)

    c.save()
    buf.seek(0)
    return buf.read()


def _safe_filename_part(text: str) -> str:
    """Strip non-ASCII / special chars to make a safe filename segment."""
    import re
    return re.sub(r'[^\w؀-ۿ]', '_', text).strip('_')[:30]


def _auto_send_invoice_whatsapp(order) -> None:
    """Generate Arabic invoice PDF and send it to the customer via WhatsApp (non-blocking)."""
    import threading

    def _do():
        try:
            from apps.notifications.service import _get_config, normalize_phone_to_wa, _openwa_send_document
            config = _get_config()
            if not config.whatsapp_enabled or not config.openwa_base_url or not config.openwa_api_key:
                return
            chat_id = normalize_phone_to_wa(order.phone)
            if not chat_id:
                return
            pdf_bytes = _generate_invoice_pdf(order, lang='ar')
            safe_name = _safe_filename_part(order.full_name)
            filename  = f'{safe_name}_{order.id}.pdf'
            caption   = _ar(f'مرحباً {order.full_name}، مرفق فاتورة طلبك رقم #{order.id}. شكراً لتعاملكم مع مجموعة الصاوي 🎉')
            _openwa_send_document(chat_id, pdf_bytes, filename, caption, config)
        except Exception as exc:
            import logging
            logging.getLogger(__name__).error('auto_send_invoice error: %s', exc)

    threading.Thread(target=_do, daemon=True).start()


class AdminOrderInvoicePDFView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        try:
            order = Order.objects.prefetch_related('items__product').get(pk=pk)
        except Order.DoesNotExist:
            return Response({'detail': 'الطلب غير موجود'}, status=status.HTTP_404_NOT_FOUND)

        lang = request.query_params.get('lang', 'ar')
        is_ar = (lang == 'ar')

        from django.http import HttpResponse
        pdf_bytes = _generate_invoice_pdf(order, lang=lang)
        safe_name = _safe_filename_part(order.full_name)
        filename = f'{safe_name}_{order.id}.pdf'
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


# ─────────────────────────────────────────────────────────────────────────────
# Notify
# ─────────────────────────────────────────────────────────────────────────────

class AdminOrderNotifyView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        try:
            order = Order.objects.prefetch_related('items__product').get(pk=pk)
        except Order.DoesNotExist:
            return Response({'detail': 'الطلب غير موجود'}, status=status.HTTP_404_NOT_FOUND)

        channel = request.data.get('channel', 'whatsapp')
        lang = request.data.get('lang', 'ar')
        is_ar = (lang == 'ar')

        # Build items summary
        items_lines = []
        for item in order.items.all():
            pname = ''
            if item.product:
                pname = item.product.name_ar if is_ar else (item.product.name_en or item.product.name_ar)
            else:
                pname = 'منتج محذوف' if is_ar else 'Deleted product'
            if is_ar:
                items_lines.append(f'• {pname} × {item.quantity} = {float(item.total_price):.2f} ج.م')
            else:
                items_lines.append(f'• {pname} × {item.quantity} = {float(item.total_price):.2f} EGP')

        status_labels = {
            'pending': 'في الانتظار' if is_ar else 'Pending',
            'confirmed': 'مؤكد' if is_ar else 'Confirmed',
            'processing': 'قيد المعالجة' if is_ar else 'Processing',
            'shipped': 'تم الشحن' if is_ar else 'Shipped',
            'delivered': 'تم التسليم' if is_ar else 'Delivered',
            'cancelled': 'ملغي' if is_ar else 'Cancelled',
        }
        status_label = status_labels.get(order.status, order.status)

        if is_ar:
            msg_lines = [
                f'مرحباً {order.full_name} 👋',
                '',
                f'تم استلام طلبك بنجاح ✅',
                f'──────────────────',
                f'🔢 رقم الطلب: *#{order.id}*',
                '',
                '📦 *المنتجات:*',
            ] + items_lines + [
                '',
                f'──────────────────',
                f'💰 *الإجمالي: {float(order.total):.2f} ج.م*',
                f'🔖 الحالة: {status_label}',
                '',
                'لتأكيد طلبك رد بـ *تأكيد*',
                'لإلغاء طلبك رد بـ *إلغاء*',
                '',
                'شكراً لثقتك في *محمد الصاوي* ❤️',
            ]
        else:
            msg_lines = [
                f'Hello {order.full_name} 👋',
                '',
                'Your order has been received ✅',
                '──────────────────',
                f'🔢 Order: *#{order.id}*',
                '',
                '📦 *Items:*',
            ] + items_lines + [
                '',
                '──────────────────',
                f'💰 *Total: {float(order.total):.2f} EGP*',
                f'🔖 Status: {status_label}',
                '',
                'Reply *confirm* to confirm your order',
                'Reply *cancel* to cancel your order',
                '',
                'Thank you for shopping with Elsawy Group! 🙏',
            ]

        message = '\n'.join(msg_lines)

        if channel == 'whatsapp':
            from apps.notifications.models import NotificationConfig
            from apps.notifications.service import _openwa_send, normalize_phone_to_wa
            config = NotificationConfig.get()
            if config.whatsapp_enabled and config.openwa_base_url and config.openwa_api_key:
                chat_id = normalize_phone_to_wa(order.phone)
                if chat_id:
                    success = _openwa_send(chat_id, message, config)
                    if success:
                        return Response({'sent': True})
            # Fallback: open wa.me in browser
            import urllib.parse
            phone = order.phone.strip().replace(' ', '').replace('-', '')
            if phone.startswith('0'):
                phone = '20' + phone[1:]
            elif not phone.startswith('+') and not phone.startswith('20'):
                phone = '20' + phone
            phone = phone.lstrip('+')
            wa_url = f'https://wa.me/{phone}?text={urllib.parse.quote(message)}'
            return Response({'url': wa_url})

        elif channel == 'telegram':
            import urllib.parse
            phone = order.phone.strip().replace(' ', '').replace('-', '')
            digits = ''.join(c for c in phone if c.isdigit())
            tg_url = f'https://t.me/+{digits}'
            return Response({'url': tg_url})

        elif channel == 'email':
            if not order.email:
                return Response({'sent': False, 'reason': 'no_email'})
            from django.core.mail import send_mail
            from django.conf import settings as django_settings
            subject = f'تأكيد طلبك #{order.id} — مجموعة الصاوي' if is_ar else f'Order #{order.id} Confirmation — Elsawy Group'
            try:
                send_mail(
                    subject=subject,
                    message=message,
                    from_email=getattr(django_settings, 'DEFAULT_FROM_EMAIL', 'noreply@elsawy.com'),
                    recipient_list=[order.email],
                    fail_silently=False,
                )
                return Response({'sent': True})
            except Exception as exc:
                return Response({'sent': False, 'reason': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'detail': 'قناة غير معروفة'}, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
# Sales Chart
# ─────────────────────────────────────────────────────────────────────────────

class AdminReportsSalesChartView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        from django.db.models.functions import TruncDate
        days = int(request.query_params.get('days', 30))
        since = timezone.now() - timedelta(days=days)

        orders_qs = Order.objects.filter(created_at__gte=since)

        # Daily revenue
        daily = (
            orders_qs
            .annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(revenue=Sum('total'))
            .order_by('day')
        )

        # Build a complete date range (fill missing days with 0)
        date_map = {row['day'].isoformat(): float(row['revenue'] or 0) for row in daily}
        labels = []
        values = []
        for i in range(days):
            d = (timezone.now() - timedelta(days=days - 1 - i)).date()
            ds = d.isoformat()
            labels.append(ds)
            values.append(date_map.get(ds, 0.0))

        # Status breakdown
        status_breakdown = {
            s[0]: orders_qs.filter(status=s[0]).count()
            for s in Order.STATUS_CHOICES
        }

        # Payment breakdown
        payment_breakdown = {}
        for pm, _ in Order.PAYMENT_CHOICES:
            payment_breakdown[pm] = orders_qs.filter(payment_method=pm).count()

        return Response({
            'labels': labels,
            'values': values,
            'status_breakdown': status_breakdown,
            'payment_breakdown': payment_breakdown,
        })
