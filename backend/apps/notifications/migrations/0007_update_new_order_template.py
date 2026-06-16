from django.db import migrations

NEW_BODY = (
    'مرحباً {customer_name} 👋\n\n'
    'تم استلام طلبك بنجاح ✅\n'
    '──────────────────\n'
    '📦 *المنتجات:*\n'
    '{items_text}\n'
    '──────────────────\n'
    '💵 المجموع الفرعي: {subtotal} ج.م\n'
    '🚚 الشحن: {shipping_fee} ج.م\n'
    '💰 *الإجمالي: {total} ج.م*\n'
    '💳 طريقة الدفع: {payment_method}\n'
    '📍 العنوان: {address}، {city} - {governorate}\n'
    '🔖 الحالة: {status_display}\n'
    '──────────────────\n'
    'لتأكيد طلبك رد بـ *تأكيد*\n'
    'لإلغاء طلبك رد بـ *إلغاء*\n\n'
    'شكراً لثقتك في *محمد الصاوي* ❤️'
)

NEW_VARS = [
    'order_id', 'customer_name', 'date', 'items_text', 'subtotal',
    'shipping_fee', 'discount', 'total', 'payment_method', 'city',
    'governorate', 'address', 'status_display',
]


def apply(apps, schema_editor):
    MessageTemplate = apps.get_model('notifications', 'MessageTemplate')
    try:
        tmpl = MessageTemplate.objects.get(key='customer_new_order_wa')
    except MessageTemplate.DoesNotExist:
        return
    tmpl.body = NEW_BODY
    tmpl.default_body = NEW_BODY
    tmpl.available_vars = NEW_VARS
    tmpl.save()


class Migration(migrations.Migration):

    dependencies = [
        ('notifications', '0006_whatsappinboundlog'),
    ]

    operations = [
        migrations.RunPython(apply, migrations.RunPython.noop),
    ]
