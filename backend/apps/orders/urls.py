from django.urls import path
from .views import (
    CartView, AddToCartView, UpdateCartItemView, RemoveCartItemView, ApplyCouponView,
    PlaceOrderView, MyOrdersView, OrderDetailView,
    AdminOrderListView, AdminOrderDetailView, AdminOrderStatusView,
)

urlpatterns = [
    path('cart/', CartView.as_view(), name='cart'),
    path('cart/add/', AddToCartView.as_view(), name='cart-add'),
    path('cart/update/<int:item_id>/', UpdateCartItemView.as_view(), name='cart-update'),
    path('cart/remove/<int:item_id>/', RemoveCartItemView.as_view(), name='cart-remove'),
    path('cart/apply-coupon/', ApplyCouponView.as_view(), name='cart-apply-coupon'),
    path('orders/place/', PlaceOrderView.as_view(), name='order-place'),
    path('orders/my-orders/', MyOrdersView.as_view(), name='my-orders'),
    path('orders/<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    # Admin
    path('admin/orders/', AdminOrderListView.as_view(), name='admin-order-list'),
    path('admin/orders/<int:pk>/', AdminOrderDetailView.as_view(), name='admin-order-detail'),
    path('admin/orders/<int:pk>/status/', AdminOrderStatusView.as_view(), name='admin-order-status'),
]
