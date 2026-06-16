from django.urls import path
from .views import SalesReportView, TopProductsView, DashboardStatsView

urlpatterns = [
    path('admin/reports/sales/', SalesReportView.as_view(), name='admin-report-sales'),
    path('admin/reports/top-products/', TopProductsView.as_view(), name='admin-report-top-products'),
    path('admin/dashboard/stats/', DashboardStatsView.as_view(), name='admin-dashboard-stats'),
]
