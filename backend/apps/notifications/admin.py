from django.contrib import admin
from .models import NotificationConfig, WhatsAppInboundLog


@admin.register(WhatsAppInboundLog)
class WhatsAppInboundLogAdmin(admin.ModelAdmin):
    list_display = ('created_at', 'display_phone', 'notify_name', 'matched_action', 'matched_order', 'body')
    list_filter = ('matched_action',)
    search_fields = ('display_phone', 'notify_name', 'body', 'from_id')
    readonly_fields = ('from_id', 'display_phone', 'notify_name', 'body', 'matched_action', 'matched_order', 'note', 'created_at')
    ordering = ('-created_at',)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(NotificationConfig)
class NotificationConfigAdmin(admin.ModelAdmin):
    fieldsets = (
        ('📧 البريد الإلكتروني', {
            'fields': (
                'email_enabled', 'smtp_host', 'smtp_port', 'smtp_use_tls',
                'smtp_username', 'smtp_password', 'from_email', 'from_name',
                'recipient_emails',
            ),
        }),
        ('💬 تيليجرام', {
            'fields': ('telegram_enabled', 'telegram_bot_token', 'telegram_chat_ids'),
        }),
        ('📱 واتساب (OpenWA)', {
            'fields': (
                'whatsapp_enabled',
                'openwa_base_url', 'openwa_api_key', 'openwa_session_id',
                'whatsapp_admin_numbers', 'whatsapp_webhook_secret',
                'notify_customer_on_order', 'notify_customer_on_status',
            ),
        }),
        ('🔔 أحداث الإشعارات (للإدارة)', {
            'fields': (
                'notify_new_order', 'notify_order_status',
                'notify_new_quote', 'notify_new_contact',
            ),
        }),
    )

    def has_add_permission(self, request):
        return not NotificationConfig.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
