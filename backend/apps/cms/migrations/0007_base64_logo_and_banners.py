from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('cms', '0006_add_logo_to_sitesettings'),
    ]

    operations = [
        migrations.AlterField(
            model_name='banner',
            name='image',
            field=models.TextField(verbose_name='صورة الكمبيوتر (Desktop)'),
        ),
        migrations.AlterField(
            model_name='banner',
            name='mobile_image',
            field=models.TextField(blank=True, default='', verbose_name='صورة الموبايل (Mobile)'),
        ),
        migrations.AlterField(
            model_name='sitesettings',
            name='logo',
            field=models.TextField(blank=True, default='', verbose_name='شعار الموقع'),
        ),
    ]
