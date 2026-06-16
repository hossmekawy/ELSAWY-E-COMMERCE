from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('cms', '0013_add_images_to_static_page'),
    ]

    operations = [
        migrations.AddField(
            model_name='sitesettings',
            name='favicon',
            field=models.TextField(blank=True, default='', verbose_name='أيقونة الموقع (Favicon)'),
        ),
    ]
