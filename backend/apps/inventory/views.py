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


class AdminInventoryAdjustView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        serializer = StockAdjustSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            product = Product.objects.get(pk=data['product_id'])
        except Product.DoesNotExist:
            return Response({'detail': 'المنتج غير موجود'}, status=status.HTTP_404_NOT_FOUND)

        movement = StockMovement.objects.create(
            product=product,
            movement_type=data['movement_type'],
            quantity=data['quantity'],
            reference_note=data.get('reference_note', ''),
            created_by=request.user,
        )
        # Update stock
        if data['movement_type'] == 'in':
            product.stock += data['quantity']
        elif data['movement_type'] == 'out':
            product.stock = max(0, product.stock - data['quantity'])
        else:
            product.stock = max(0, data['quantity'])
        product.save()

        return Response(StockMovementSerializer(movement).data, status=status.HTTP_201_CREATED)
