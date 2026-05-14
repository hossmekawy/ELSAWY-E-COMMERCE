from django.urls import path
from .views import SalesReportView, TopProductsView

urlpatterns = [
    path('admin/reports/sales/', SalesReportView.as_view(), name='admin-report-sales'),
    path('admin/reports/top-products/', TopProductsView.as_view(), name='admin-report-top-products'),
]
