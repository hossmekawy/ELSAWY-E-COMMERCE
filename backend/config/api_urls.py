from django.urls import path, include

urlpatterns = [
    path('', include('apps.accounts.urls')),
    path('', include('apps.products.urls')),
    path('', include('apps.orders.urls')),
    path('', include('apps.quotes.urls')),
    path('', include('apps.spare_parts.urls')),
    path('', include('apps.services.urls')),
    path('', include('apps.promotions.urls')),
    path('', include('apps.cms.urls')),
    path('', include('apps.inventory.urls')),
    path('', include('apps.reports.urls')),
    path('', include('apps.notifications.urls')),
    path('', include('apps.production_lines.urls')),
    path('', include('apps.analytics.urls')),
]
