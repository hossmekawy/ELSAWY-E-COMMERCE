from django.urls import path
from .views import (
    TrackEventView,
    AnalyticsOverviewView,
    AnalyticsChartView,
    AnalyticsProductsView,
    AnalyticsFunnelView,
    AnalyticsVisitorsView,
)

urlpatterns = [
    # Public tracking
    path('analytics/track/', TrackEventView.as_view(), name='analytics-track'),

    # Admin reads
    path('admin/analytics/overview/', AnalyticsOverviewView.as_view(), name='analytics-overview'),
    path('admin/analytics/chart/', AnalyticsChartView.as_view(), name='analytics-chart'),
    path('admin/analytics/products/', AnalyticsProductsView.as_view(), name='analytics-products'),
    path('admin/analytics/funnel/', AnalyticsFunnelView.as_view(), name='analytics-funnel'),
    path('admin/analytics/visitors/', AnalyticsVisitorsView.as_view(), name='analytics-visitors'),
]
