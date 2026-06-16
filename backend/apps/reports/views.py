from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Sum, Count, F, Avg, Q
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
        total_revenue = float(orders.aggregate(total=Sum('total'))['total'] or 0)
        total_orders = orders.count()
        avg_order_value = float(orders.aggregate(avg=Avg('total'))['avg'] or 0)
        # New customers: users who placed their first-ever order within the period
        from django.db.models import Min
        from apps.accounts.models import User
        new_customers = (
            Order.objects
            .values('user')
            .annotate(first_order=Min('created_at'))
            .filter(first_order__gte=since, user__isnull=False)
            .count()
        )
        status_breakdown = {
            s[0]: orders.filter(status=s[0]).count()
            for s in Order.STATUS_CHOICES
        }
        return Response({
            'period_days': days,
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'avg_order_value': round(avg_order_value, 2),
            'new_customers': new_customers,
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
            .annotate(total_sold=Sum('quantity'), total_revenue=Sum('total_price'))
            .order_by('-total_sold')[:10]
        )
        result = [
            {
                'id': row['product__id'],
                'name_ar': row['product__name_ar'],
                'total_sold': row['total_sold'],
                'total_revenue': float(row['total_revenue'] or 0),
            }
            for row in top
        ]
        return Response(result)


class DashboardStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        now = timezone.now()
        today = now.date()
        yesterday = today - timedelta(days=1)

        orders_all = Order.objects.all()
        orders_today = orders_all.filter(created_at__date=today)
        orders_yesterday = orders_all.filter(created_at__date=yesterday)

        today_revenue = float(orders_today.aggregate(r=Sum('total'))['r'] or 0)
        yesterday_revenue = float(orders_yesterday.aggregate(r=Sum('total'))['r'] or 0)
        today_count = orders_today.count()
        yesterday_count = orders_yesterday.count()

        pending_orders = orders_all.filter(status__in=['pending', 'confirmed', 'processing']).count()

        # Total revenue (all time)
        total_revenue = float(orders_all.aggregate(r=Sum('total'))['r'] or 0)
        total_orders = orders_all.count()

        # Products
        low_stock = Product.objects.filter(is_active=True, stock__lte=5, stock__gt=0).count()
        out_of_stock = Product.objects.filter(is_active=True, stock=0).count()
        total_products = Product.objects.filter(is_active=True).count()

        # Customers
        from apps.accounts.models import User
        total_customers = User.objects.filter(is_staff=False).count()
        new_customers_today = User.objects.filter(is_staff=False, date_joined__date=today).count()

        # Quotes
        from apps.quotes.models import QuoteRequest
        new_quotes = QuoteRequest.objects.filter(status='new').count()
        total_quotes = QuoteRequest.objects.count()

        # Service requests
        from apps.services.models import ServiceRequest
        new_service = ServiceRequest.objects.filter(status='new').count()
        total_service = ServiceRequest.objects.count()

        # Recent orders (5)
        recent_orders = list(
            orders_all.order_by('-created_at').values(
                'id', 'full_name', 'phone', 'total', 'status', 'created_at'
            )[:5]
        )
        for o in recent_orders:
            o['total'] = float(o['total'])
            o['created_at'] = o['created_at'].isoformat()

        # Recent quotes (5)
        recent_quotes = list(
            QuoteRequest.objects.order_by('-created_at').values(
                'id', 'full_name', 'company_name', 'phone', 'status', 'created_at'
            )[:5]
        )
        for q in recent_quotes:
            q['created_at'] = q['created_at'].isoformat()

        # Recent service requests (5)
        recent_service = list(
            ServiceRequest.objects.order_by('-created_at').values(
                'id', 'full_name', 'phone', 'machine_model', 'status', 'created_at'
            )[:5]
        )
        for s in recent_service:
            s['created_at'] = s['created_at'].isoformat()

        # Status breakdown for orders
        status_breakdown = {
            s[0]: orders_all.filter(status=s[0]).count()
            for s in Order.STATUS_CHOICES
        }

        return Response({
            'today': {
                'revenue': today_revenue,
                'orders': today_count,
                'revenue_vs_yesterday': today_revenue - yesterday_revenue,
                'orders_vs_yesterday': today_count - yesterday_count,
            },
            'totals': {
                'revenue': total_revenue,
                'orders': total_orders,
                'customers': total_customers,
                'products': total_products,
            },
            'alerts': {
                'pending_orders': pending_orders,
                'low_stock': low_stock,
                'out_of_stock': out_of_stock,
                'new_quotes': new_quotes,
                'new_service': new_service,
                'new_customers_today': new_customers_today,
            },
            'totals_extra': {
                'quotes': total_quotes,
                'service': total_service,
            },
            'status_breakdown': status_breakdown,
            'recent_orders': recent_orders,
            'recent_quotes': recent_quotes,
            'recent_service': recent_service,
        })
