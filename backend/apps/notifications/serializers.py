from rest_framework import serializers
from .models import NotificationConfig, MessageTemplate


class MessageTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageTemplate
        fields = ['key', 'name', 'channel', 'available_vars', 'subject', 'body', 'default_subject', 'default_body', 'updated_at']
        read_only_fields = ['key', 'name', 'channel', 'available_vars', 'default_subject', 'default_body', 'updated_at']


class NotificationConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationConfig
        fields = '__all__'
        read_only_fields = ['id']

    def validate_recipient_emails(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError('يجب أن تكون قائمة')
        emails = [e.strip() for e in value if e and '@' in str(e)]
        if len(emails) > 10:
            raise serializers.ValidationError('الحد الأقصى 10 عناوين بريد إلكتروني')
        return emails

    def validate_telegram_chat_ids(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError('يجب أن تكون قائمة')
        ids = [str(c).strip() for c in value if str(c).strip()]
        if len(ids) > 5:
            raise serializers.ValidationError('الحد الأقصى 5 Chat IDs')
        return ids
