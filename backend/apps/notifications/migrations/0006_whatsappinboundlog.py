from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('orders', '0001_initial'),
        ('notifications', '0005_add_notify_new_service'),
    ]

    operations = [
        migrations.CreateModel(
            name='WhatsAppInboundLog',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('from_id', models.CharField(max_length=100, verbose_name='معرّف المُرسِل')),
                ('display_phone', models.CharField(blank=True, default='', max_length=30, verbose_name='رقم الهاتف')),
                ('notify_name', models.CharField(blank=True, default='', max_length=200, verbose_name='اسم المُرسِل')),
                ('body', models.TextField(blank=True, default='', verbose_name='نص الرسالة')),
                ('matched_action', models.CharField(choices=[('confirm', 'تأكيد طلب'), ('cancel', 'إلغاء طلب'), ('none', 'رسالة عادية')], default='none', max_length=10, verbose_name='الإجراء')),
                ('note', models.CharField(blank=True, default='', max_length=300, verbose_name='ملاحظة')),
                ('created_at', models.DateTimeField(auto_now_add=True, verbose_name='التاريخ')),
                ('matched_order', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='whatsapp_inbound_logs', to='orders.order', verbose_name='الطلب المرتبط')),
            ],
            options={
                'verbose_name': 'رسالة واتساب واردة',
                'verbose_name_plural': 'رسائل واتساب واردة',
                'ordering': ['-created_at'],
            },
        ),
    ]
