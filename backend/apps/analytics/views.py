from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, Q
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PageView, ProductView, CartEvent, detect_device, classify_source, classify_page


def _get_ip(request):
    xff = request.META.get('HTTP_X_FORWARDED_FOR')
    if xff:
        return xff.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


# ── Public tracking endpoint ───────────────────────────────────────────────────

class TrackEventView(APIView):
    """Single endpoint: frontend posts every page view / cart event here."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        d = request.data
        session_id = str(d.get('session_id', ''))[:64]
        event_type = d.get('event_type', 'pageview')  # pageview | product_view | cart
        page_url = str(d.get('page_url', ''))[:500]
        referrer = str(d.get('referrer', ''))[:500]
        user_agent = str(d.get('user_agent', ''))[:1000]
        ip = _get_ip(request)
        device = detect_device(user_agent)
        user = request.user if request.user.is_authenticated else None

        if not session_id:
            return Response({'ok': False, 'error': 'session_id required'}, status=400)

        if event_type == 'pageview':
            page_type = classify_page(page_url)
            source = classify_source(referrer)
            PageView.objects.create(
                session_id=session_id,
                user=user,
                ip_address=ip,
                page_url=page_url,
                page_type=page_type,
                referrer=referrer,
                source=source,
                user_agent=user_agent,
                device_type=device,
            )

        elif event_type == 'product_view':
            from apps.products.models import Product
            product_id = d.get('product_id')
            product_name = str(d.get('product_name', ''))[:500]
            product = None
            if product_id:
                try:
                    product = Product.objects.get(id=product_id)
                    product_name = product_name or product.name_ar
                except Product.DoesNotExist:
                    pass
            ProductView.objects.create(
                session_id=session_id,
                user=user,
                product=product,
                product_name=product_name,
                ip_address=ip,
                device_type=device,
            )

        elif event_type == 'cart':
            cart_event = str(d.get('cart_event', 'add'))
            from apps.products.models import Product
            product_id = d.get('product_id')
            product_name = str(d.get('product_name', ''))[:500]
            cart_value = d.get('cart_value')
            product = None
            if product_id:
                try:
                    product = Product.objects.get(id=product_id)
                    product_name = product_name or product.name_ar
                except Product.DoesNotExist:
                    pass
            CartEvent.objects.create(
                session_id=session_id,
                user=user,
                event_type=cart_event,
                product=product,
                product_name=product_name,
                cart_value=cart_value,
                ip_address=ip,
            )

        return Response({'ok': True})


# ── Admin analytics views ───────────────────────────────────────────────────────

class AnalyticsOverviewView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        now = timezone.now()
        since = now - timedelta(days=days)
        prev_since = since - timedelta(days=days)
        today = now.date()
        yesterday = today - timedelta(days=1)

        pv = PageView.objects.all()
        pv_period = pv.filter(timestamp__gte=since)
        pv_prev = pv.filter(timestamp__gte=prev_since, timestamp__lt=since)
        pv_today = pv.filter(timestamp__date=today)
        pv_yesterday = pv.filter(timestamp__date=yesterday)

        # Visitor counts (unique sessions)
        visitors_today = pv_today.values('session_id').distinct().count()
        visitors_yesterday = pv_yesterday.values('session_id').distinct().count()
        visitors_period = pv_period.values('session_id').distinct().count()
        visitors_prev = pv_prev.values('session_id').distinct().count()

        pageviews_today = pv_today.count()
        pageviews_period = pv_period.count()

        # Device breakdown
        devices = {
            'mobile': pv_period.filter(device_type='mobile').values('session_id').distinct().count(),
            'tablet': pv_period.filter(device_type='tablet').values('session_id').distinct().count(),
            'desktop': pv_period.filter(device_type='desktop').values('session_id').distinct().count(),
        }

        # Traffic sources
        sources_qs = (
            pv_period
            .values('source')
            .annotate(count=Count('session_id', distinct=True))
            .order_by('-count')[:8]
        )
        sources = [{'source': r['source'] or 'مباشر', 'visits': r['count']} for r in sources_qs]

        # Top pages
        top_pages_qs = (
            pv_period
            .values('page_url', 'page_type')
            .annotate(views=Count('id'), unique=Count('session_id', distinct=True))
            .order_by('-views')[:10]
        )
        top_pages = list(top_pages_qs)

        # Page type breakdown
        page_types_qs = (
            pv_period
            .values('page_type')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        page_types = {r['page_type']: r['count'] for r in page_types_qs}

        # Funnel
        prod_views = ProductView.objects.filter(timestamp__gte=since).values('session_id').distinct().count()
        cart_adds = CartEvent.objects.filter(timestamp__gte=since, event_type='add').values('session_id').distinct().count()
        checkout_starts = CartEvent.objects.filter(timestamp__gte=since, event_type='checkout_start').values('session_id').distinct().count()
        from apps.orders.models import Order
        orders_done = Order.objects.filter(created_at__gte=since).count()

        funnel = {
            'product_views': prod_views,
            'cart_adds': cart_adds,
            'checkout_starts': checkout_starts,
            'orders_completed': orders_done,
        }

        def pct_change(current, previous):
            if not previous:
                return None
            return round(((current - previous) / previous) * 100, 1)

        return Response({
            'today': {
                'visitors': visitors_today,
                'pageviews': pageviews_today,
                'vs_yesterday_visitors': visitors_today - visitors_yesterday,
                'vs_yesterday_pct': pct_change(visitors_today, visitors_yesterday),
            },
            'period': {
                'days': days,
                'visitors': visitors_period,
                'pageviews': pageviews_period,
                'vs_prev_pct': pct_change(visitors_period, visitors_prev),
            },
            'devices': devices,
            'sources': sources,
            'top_pages': top_pages,
            'page_types': page_types,
            'funnel': funnel,
        })


class AnalyticsChartView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        since = timezone.now() - timedelta(days=days)

        from django.db.models.functions import TruncDate
        daily = (
            PageView.objects
            .filter(timestamp__gte=since)
            .annotate(date=TruncDate('timestamp'))
            .values('date')
            .annotate(
                pageviews=Count('id'),
                visitors=Count('session_id', distinct=True),
            )
            .order_by('date')
        )

        labels, pageviews, visitors = [], [], []
        for row in daily:
            labels.append(str(row['date']))
            pageviews.append(row['pageviews'])
            visitors.append(row['visitors'])

        return Response({'labels': labels, 'pageviews': pageviews, 'visitors': visitors})


class AnalyticsProductsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        since = timezone.now() - timedelta(days=days)

        top_viewed = (
            ProductView.objects
            .filter(timestamp__gte=since)
            .values('product__id', 'product__name_ar', 'product__slug')
            .annotate(views=Count('id'), unique_views=Count('session_id', distinct=True))
            .order_by('-views')[:15]
        )
        result = [
            {
                'id': r['product__id'],
                'name_ar': r['product__name_ar'] or '',
                'slug': r['product__slug'] or '',
                'views': r['views'],
                'unique_views': r['unique_views'],
            }
            for r in top_viewed
        ]
        return Response(result)


class AnalyticsFunnelView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        since = timezone.now() - timedelta(days=days)

        total_visitors = PageView.objects.filter(timestamp__gte=since).values('session_id').distinct().count()
        prod_viewers = ProductView.objects.filter(timestamp__gte=since).values('session_id').distinct().count()
        cart_adders = CartEvent.objects.filter(timestamp__gte=since, event_type='add').values('session_id').distinct().count()
        checkout_starters = CartEvent.objects.filter(timestamp__gte=since, event_type='checkout_start').values('session_id').distinct().count()

        from apps.orders.models import Order
        total_orders = Order.objects.filter(created_at__gte=since).count()
        # Tracked completers: only sessions that fired checkout_complete event
        tracked_completers = CartEvent.objects.filter(timestamp__gte=since, event_type='checkout_complete').values('session_id').distinct().count()

        # Use tracked_completers for funnel step; fall back to total_orders if no tracking data
        has_cart_tracking = (cart_adders + checkout_starters + tracked_completers) > 0
        completers = tracked_completers if has_cart_tracking else total_orders

        def conv(num, den):
            """Returns None (null) when denominator is 0 so frontend shows —"""
            if not den:
                return None
            return round((num / den) * 100, 1)

        has_visitor_data = total_visitors > 0

        return Response({
            'has_visitor_data': has_visitor_data,
            'has_cart_tracking': has_cart_tracking,
            'total_orders': total_orders,
            'steps': [
                {'label': 'إجمالي الزوار', 'count': total_visitors, 'color': '#3b82f6', 'conversion': 100 if has_visitor_data else None},
                {'label': 'مشاهدة منتج', 'count': prod_viewers, 'color': '#8b5cf6', 'conversion': conv(prod_viewers, total_visitors)},
                {'label': 'إضافة للسلة', 'count': cart_adders, 'color': '#f59e0b', 'conversion': conv(cart_adders, total_visitors)},
                {'label': 'بدء الدفع', 'count': checkout_starters, 'color': '#f97316', 'conversion': conv(checkout_starters, total_visitors)},
                {'label': 'إتمام الطلب', 'count': completers, 'color': '#22c55e', 'conversion': conv(completers, total_visitors)},
            ],
            'overall_conversion': conv(completers, total_visitors),
            'cart_abandonment': conv(cart_adders - checkout_starters, cart_adders) if cart_adders else None,
        })


class AnalyticsVisitorsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 7))
        since = timezone.now() - timedelta(days=days)

        recent = (
            PageView.objects
            .filter(timestamp__gte=since)
            .select_related('user')
            .order_by('-timestamp')[:100]
        )

        result = []
        for pv in recent:
            result.append({
                'id': pv.id,
                'page_url': pv.page_url,
                'page_type': pv.page_type,
                'device_type': pv.device_type,
                'source': pv.source,
                'ip_address': pv.ip_address,
                'user': pv.user.get_full_name() or pv.user.username if pv.user else None,
                'timestamp': pv.timestamp.isoformat(),
            })

        return Response(result)
