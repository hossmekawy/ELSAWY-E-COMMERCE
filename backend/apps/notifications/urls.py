from django.urls import path
from .views import (
    NotificationConfigView,
    TestEmailView,
    TestTelegramView,
    TestWhatsAppView,
    RegisterWhatsAppWebhookView,
    WhatsAppWebhookView,
    TestOrderConfirmationView,
    MessageTemplateListView,
    MessageTemplateDetailView,
    MessageTemplateResetView,
)

urlpatterns = [
    path('admin/notifications/config/', NotificationConfigView.as_view(), name='notification-config'),
    path('admin/notifications/test-email/', TestEmailView.as_view(), name='notification-test-email'),
    path('admin/notifications/test-telegram/', TestTelegramView.as_view(), name='notification-test-telegram'),
    path('admin/notifications/test-whatsapp/', TestWhatsAppView.as_view(), name='notification-test-whatsapp'),
    path('admin/notifications/register-webhook/', RegisterWhatsAppWebhookView.as_view(), name='notification-register-webhook'),
    path('admin/notifications/test-order-confirmation/', TestOrderConfirmationView.as_view(), name='notification-test-order-confirmation'),
    # Message templates
    path('admin/notifications/templates/', MessageTemplateListView.as_view(), name='message-template-list'),
    path('admin/notifications/templates/<str:key>/', MessageTemplateDetailView.as_view(), name='message-template-detail'),
    path('admin/notifications/templates/<str:key>/reset/', MessageTemplateResetView.as_view(), name='message-template-reset'),
    # Public webhook — called by OpenWA
    path('notifications/whatsapp-webhook/', WhatsAppWebhookView.as_view(), name='whatsapp-webhook'),
]
