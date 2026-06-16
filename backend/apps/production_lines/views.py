from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from .models import ProductionLine, ProductionLineMachine
from .serializers import (
    ProductionLineListSerializer, ProductionLineDetailSerializer,
    ProductionLineWriteSerializer,
    ProductionLineMachineWriteSerializer, ProductionLineMachineReadSerializer,
)


# ── Public views ─────────────────────────────────────────────────────────────

class ProductionLineListView(generics.ListAPIView):
    queryset = (ProductionLine.objects.filter(is_published=True)
                .prefetch_related('machines__product__images'))
    serializer_class = ProductionLineListSerializer
    permission_classes = [AllowAny]


class ProductionLineDetailView(generics.RetrieveAPIView):
    queryset = (ProductionLine.objects.filter(is_published=True)
                .prefetch_related('machines__product__images',
                                  'machines__product__category',
                                  'machines__product__brand'))
    serializer_class = ProductionLineDetailSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


# ── Admin views ───────────────────────────────────────────────────────────────

class AdminProductionLineListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUser]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ProductionLineWriteSerializer
        return ProductionLineListSerializer

    def get_queryset(self):
        return ProductionLine.objects.prefetch_related('machines').order_by('order', 'name_ar')


class AdminProductionLineDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        return ProductionLine.objects.prefetch_related(
            'machines__product__images',
            'machines__product__category',
            'machines__product__brand',
        )

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return ProductionLineWriteSerializer
        return ProductionLineDetailSerializer


class AdminProductionLineMachineView(APIView):
    """POST — add a machine, GET — list machines for a line."""
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        line = get_object_or_404(ProductionLine, pk=pk)
        machines = line.machines.select_related('product').prefetch_related('product__images')
        return Response(ProductionLineMachineReadSerializer(machines, many=True).data)

    def post(self, request, pk):
        line = get_object_or_404(ProductionLine, pk=pk)
        serializer = ProductionLineMachineWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(production_line=line)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AdminProductionLineMachineDetailView(APIView):
    """PUT/PATCH — update role/order; DELETE — remove machine from line."""
    permission_classes = [IsAdminUser]

    def _get_machine(self, pk, mid):
        return get_object_or_404(ProductionLineMachine, pk=mid, production_line_id=pk)

    def put(self, request, pk, mid):
        machine = self._get_machine(pk, mid)
        serializer = ProductionLineMachineWriteSerializer(machine, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def patch(self, request, pk, mid):
        return self.put(request, pk, mid)

    def delete(self, request, pk, mid):
        machine = self._get_machine(pk, mid)
        machine.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
