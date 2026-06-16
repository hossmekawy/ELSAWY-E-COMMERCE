from django.db import migrations

CONFIRM_PROMPT = (
    '\n\n━━━━━━━━━━━━━━━━━━━━\n'
    '📌 *للتأكيد أرسل:*  تأكيد\n'
    '❌ *للإلغاء أرسل:*  إلغاء'
)

NEW_TEMPLATES = [
    {
        'key': 'customer_confirm_success_wa',
        'name': 'رد تأكيد الطلب تلقائياً (واتساب)',
        'channel': 'whatsapp',
        'available_vars': ['order_id', 'customer_name'],
        'subject': '',
        'body': 'السلام عليكم {customer_name} 👋\n\n✅ *تم تأكيد طلبك #{order_id} بنجاح!*\n\nسيبدأ فريقنا في التجهيز والتواصل معك قريباً.\nشكراً — *محمد الصاوي* 🙏',
        'default_subject': '',
        'default_body': 'السلام عليكم {customer_name} 👋\n\n✅ *تم تأكيد طلبك #{order_id} بنجاح!*\n\nسيبدأ فريقنا في التجهيز والتواصل معك قريباً.\nشكراً — *محمد الصاوي* 🙏',
    },
    {
        'key': 'customer_cancel_success_wa',
        'name': 'رد إلغاء الطلب تلقائياً (واتساب)',
        'channel': 'whatsapp',
        'available_vars': ['order_id', 'customer_name'],
        'subject': '',
        'body': 'السلام عليكم {customer_name} 👋\n\n❌ *تم إلغاء طلبك #{order_id}.*\n\nنأسف لذلك. إن كان لديك أي استفسار يمكنك التواصل معنا مرة أخرى.\nشكراً — *محمد الصاوي* 🙏',
        'default_subject': '',
        'default_body': 'السلام عليكم {customer_name} 👋\n\n❌ *تم إلغاء طلبك #{order_id}.*\n\nنأسف لذلك. إن كان لديك أي استفسار يمكنك التواصل معنا مرة أخرى.\nشكراً — *محمد الصاوي* 🙏',
    },
    {
        'key': 'customer_no_pending_order_wa',
        'name': 'لا يوجد طلب معلق للعميل (واتساب)',
        'channel': 'whatsapp',
        'available_vars': ['customer_name'],
        'subject': '',
        'body': 'السلام عليكم 👋\n\nلم نجد طلباً معلقاً مرتبطاً برقمك.\nإن كان لديك استفسار يمكنك التواصل معنا مباشرة.\nشكراً — *محمد الصاوي* 🙏',
        'default_subject': '',
        'default_body': 'السلام عليكم 👋\n\nلم نجد طلباً معلقاً مرتبطاً برقمك.\nإن كان لديك استفسار يمكنك التواصل معنا مباشرة.\nشكراً — *محمد الصاوي* 🙏',
    },
]


def apply(apps, schema_editor):
    MessageTemplate = apps.get_model('notifications', 'MessageTemplate')

    # Add new templates
    for t in NEW_TEMPLATES:
        MessageTemplate.objects.get_or_create(
            key=t['key'],
            defaults={k: v for k, v in t.items() if k != 'key'},
        )

    # Update customer_new_order_wa to include the confirmation prompt
    try:
        tmpl = MessageTemplate.objects.get(key='customer_new_order_wa')
        new_default = tmpl.default_body + CONFIRM_PROMPT
        # Only append to body if it hasn't been customized (still equals old default)
        if tmpl.body == tmpl.default_body:
            tmpl.body = new_default
        tmpl.default_body = new_default
        tmpl.save()
    except MessageTemplate.DoesNotExist:
        pass


class Migration(migrations.Migration):

    dependencies = [
        ('notifications', '0003_messagetemplate'),
    ]

    operations = [
        migrations.RunPython(apply, migrations.RunPython.noop),
    ]
