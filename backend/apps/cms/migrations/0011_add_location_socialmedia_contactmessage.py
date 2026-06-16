from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('cms', '0010_add_coupon_code_to_popup'),
    ]

    operations = [
        migrations.CreateModel(
            name='Location',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name_ar', models.CharField(max_length=200, verbose_name='الاسم بالعربية')),
                ('name_en', models.CharField(blank=True, default='', max_length=200, verbose_name='Name (EN)')),
                ('address_ar', models.CharField(max_length=500, verbose_name='العنوان بالعربية')),
                ('address_en', models.CharField(blank=True, default='', max_length=500, verbose_name='Address (EN)')),
                ('phone', models.CharField(blank=True, default='', max_length=30, verbose_name='رقم الهاتف')),
                ('working_hours_ar', models.CharField(blank=True, default='', max_length=300, verbose_name='ساعات العمل (عربي)')),
                ('working_hours_en', models.CharField(blank=True, default='', max_length=300, verbose_name='Working Hours (EN)')),
                ('map_url', models.URLField(blank=True, default='', max_length=1000, verbose_name='رابط الخريطة')),
                ('is_active', models.BooleanField(default=True, verbose_name='مفعّل')),
                ('order', models.PositiveIntegerField(default=0, verbose_name='الترتيب')),
            ],
            options={
                'verbose_name': 'فرع',
                'verbose_name_plural': 'الفروع',
                'ordering': ['order', 'id'],
            },
        ),
        migrations.CreateModel(
            name='SocialMedia',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('platform', models.CharField(
                    choices=[
                        ('facebook', 'Facebook'), ('instagram', 'Instagram'), ('youtube', 'YouTube'),
                        ('tiktok', 'TikTok'), ('twitter', 'X / Twitter'), ('linkedin', 'LinkedIn'),
                        ('whatsapp', 'WhatsApp'), ('telegram', 'Telegram'), ('snapchat', 'Snapchat'),
                        ('threads', 'Threads'), ('pinterest', 'Pinterest'),
                    ],
                    max_length=30, unique=True, verbose_name='المنصة',
                )),
                ('url', models.URLField(max_length=500, verbose_name='الرابط')),
                ('is_active', models.BooleanField(default=True, verbose_name='مفعّل')),
                ('order', models.PositiveIntegerField(default=0, verbose_name='الترتيب')),
            ],
            options={
                'verbose_name': 'رابط تواصل اجتماعي',
                'verbose_name_plural': 'روابط التواصل الاجتماعي',
                'ordering': ['order', 'id'],
            },
        ),
        migrations.CreateModel(
            name='ContactMessage',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=200, verbose_name='الاسم')),
                ('email', models.EmailField(verbose_name='البريد الإلكتروني')),
                ('phone', models.CharField(blank=True, default='', max_length=30, verbose_name='رقم الهاتف')),
                ('message', models.TextField(verbose_name='الرسالة')),
                ('status', models.CharField(
                    choices=[('new', 'جديد'), ('read', 'مقروء'), ('replied', 'تم الرد')],
                    default='new', max_length=20, verbose_name='الحالة',
                )),
                ('created_at', models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الإرسال')),
                ('ip_address', models.GenericIPAddressField(blank=True, null=True, verbose_name='عنوان IP')),
            ],
            options={
                'verbose_name': 'رسالة تواصل',
                'verbose_name_plural': 'رسائل التواصل',
                'ordering': ['-created_at'],
            },
        ),
    ]
