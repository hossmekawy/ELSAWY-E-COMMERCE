from django.db import transaction
from rest_framework import generics, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.products.models import Product
from .models import StockMovement
from .serializers import StockMovementSerializer, StockAdjustSerializer


class AdminInventoryView(generics.ListAPIView):
    queryset = StockMovement.objects.all().select_related('product', 'created_by')
    serializer_class = StockMovementSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ['movement_type', 'product']
    ordering_fields = ['created_at']
    ordering = ['-created_at']


class AdminInventoryAdjustView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        serializer = StockAdjustSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        with transaction.atomic():
            try:
                product = Product.objects.select_for_update().get(pk=data['product_id'])
            except Product.DoesNotExist:
                return Response({'detail': 'المنتج غير موجود'}, status=status.HTTP_404_NOT_FOUND)

            if data['movement_type'] == 'out' and product.stock < data['quantity']:
                return Response(
                    {'detail': f'الكمية المطلوبة ({data["quantity"]}) أكبر من المخزون المتاح ({product.stock})'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if data['movement_type'] == 'in':
                product.stock += data['quantity']
            elif data['movement_type'] == 'out':
                product.stock -= data['quantity']
            else:  # adjustment: set stock to the given value
                product.stock = data['quantity']
            product.save(update_fields=['stock'])

            movement = StockMovement.objects.create(
                product=product,
                movement_type=data['movement_type'],
                quantity=data['quantity'],
                reference_note=data.get('reference_note', ''),
                created_by=request.user,
            )

        return Response(StockMovementSerializer(movement).data, status=status.HTTP_201_CREATED)


class AdminInventoryBulkAdjustView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        items = request.data.get('items', [])
        if not items:
            return Response({'detail': 'No items'}, status=status.HTTP_400_BAD_REQUEST)
        results = []
        for item in items:
            try:
                with transaction.atomic():
                    product_id = item['product_id']
                    movement_type = item.get('movement_type', 'adjustment')
                    quantity = int(item.get('quantity', 0))
                    note = item.get('reference_note', '')

                    if quantity <= 0:
                        raise ValueError('الكمية يجب أن تكون أكبر من صفر')

                    product = Product.objects.select_for_update().get(pk=product_id)

                    if movement_type == 'out' and product.stock < quantity:
                        raise ValueError(f'المخزون غير كافٍ ({product.stock} متوفر)')

                    if movement_type == 'in':
                        product.stock += quantity
                    elif movement_type == 'out':
                        product.stock -= quantity
                    else:  # adjustment
                        product.stock = quantity
                    product.save(update_fields=['stock'])

                    StockMovement.objects.create(
                        product=product, movement_type=movement_type,
                        quantity=quantity, reference_note=note, created_by=request.user,
                    )
                    results.append({'product_id': product.id, 'new_stock': product.stock})
            except (Product.DoesNotExist, KeyError, ValueError) as e:
                results.append({'product_id': item.get('product_id'), 'error': str(e)})
        return Response({'results': results})


class AdminStockLevelsView(generics.ListAPIView):
    """Current stock levels for all products"""
    permission_classes = [IsAdminUser]

    def list(self, request):
        search = request.query_params.get('search', '')
        qs = Product.objects.filter(is_active=True).select_related('category')
        if search:
            qs = qs.filter(name_ar__icontains=search) | qs.filter(name_en__icontains=search) | qs.filter(sku__icontains=search)
        data = [{
            'id': p.id, 'name_ar': p.name_ar, 'name_en': p.name_en,
            'sku': p.sku, 'stock': p.stock,
            'category_name': p.category.name_ar if p.category else '',
            'main_image': p.main_image or '',
        } for p in qs[:200]]
        return Response({'results': data, 'count': len(data)})
