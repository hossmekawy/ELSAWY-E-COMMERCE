from django.urls import path
from .views import (
    CartView, AddToCartView, UpdateCartItemView, RemoveCartItemView,
    ApplyCouponView, ValidateCouponView,
    PlaceOrderView, MyOrdersView, OrderDetailView,
    AdminOrderListView, AdminOrderDetailView, AdminOrderStatusView,
    AdminOrderStatsView, AdminOrderProductSearchView,
    ShippingZoneListView, AdminShippingZoneView, AdminShippingZoneDetailView,
    AdminShippingZoneBulkView,
    AdminOrderInvoicePDFView, AdminOrderNotifyView, AdminReportsSalesChartView,
)

urlpatterns = [
    path('cart/', CartView.as_view(), name='cart'),
    path('cart/add/', AddToCartView.as_view(), name='cart-add'),
    path('cart/update/<int:item_id>/', UpdateCartItemView.as_view(), name='cart-update'),
    path('cart/remove/<int:item_id>/', RemoveCartItemView.as_view(), name='cart-remove'),
    path('cart/apply-coupon/', ApplyCouponView.as_view(), name='cart-apply-coupon'),
    path('orders/validate-coupon/', ValidateCouponView.as_view(), name='validate-coupon'),
    path('orders/place/', PlaceOrderView.as_view(), name='order-place'),
    path('orders/my-orders/', MyOrdersView.as_view(), name='my-orders'),
    path('orders/<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    # Shipping zones (public)
    path('shipping-zones/', ShippingZoneListView.as_view(), name='shipping-zones'),
    # Admin — static paths BEFORE <int:pk>/ to avoid Django misrouting
    path('admin/orders/stats/', AdminOrderStatsView.as_view(), name='admin-order-stats'),
    path('admin/orders/products/', AdminOrderProductSearchView.as_view(), name='admin-order-product-search'),
    path('admin/reports/sales-chart/', AdminReportsSalesChartView.as_view(), name='admin-reports-chart'),
    path('admin/orders/', AdminOrderListView.as_view(), name='admin-order-list'),
    # Per-order sub-actions (longer paths BEFORE generic <int:pk>/)
    path('admin/orders/<int:pk>/invoice/', AdminOrderInvoicePDFView.as_view(), name='admin-order-invoice'),
    path('admin/orders/<int:pk>/notify/', AdminOrderNotifyView.as_view(), name='admin-order-notify'),
    path('admin/orders/<int:pk>/', AdminOrderDetailView.as_view(), name='admin-order-detail'),
    path('admin/orders/<int:pk>/status/', AdminOrderStatusView.as_view(), name='admin-order-status'),
    path('admin/shipping-zones/bulk/', AdminShippingZoneBulkView.as_view(), name='admin-shipping-zones-bulk'),
    path('admin/shipping-zones/', AdminShippingZoneView.as_view(), name='admin-shipping-zones'),
    path('admin/shipping-zones/<int:pk>/', AdminShippingZoneDetailView.as_view(), name='admin-shipping-zone-detail'),
]
