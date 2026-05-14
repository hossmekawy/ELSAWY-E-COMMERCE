from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Sum, Count, F
from django.utils import timezone
from datetime import timedelta
from apps.orders.models import Order, OrderItem
from apps.products.models import Product


class SalesReportView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        since = timezone.now() - timedelta(days=days)
        orders = Order.objects.filter(created_at__gte=since)
        total_revenue = orders.aggregate(total=Sum('total'))['total'] or 0
        total_orders = orders.count()
        status_breakdown = {
            s[0]: orders.filter(status=s[0]).count()
            for s in Order.STATUS_CHOICES
        }
        return Response({
            'period_days': days,
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'status_breakdown': status_breakdown,
        })


class TopProductsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        since = timezone.now() - timedelta(days=days)
        top = (
            OrderItem.objects
            .filter(order__created_at__gte=since)
            .values('product__id', 'product__name_ar')
            .annotate(total_sold=Sum('quantity'), revenue=Sum('total_price'))
            .order_by('-total_sold')[:10]
        )
        return Response(list(top))
