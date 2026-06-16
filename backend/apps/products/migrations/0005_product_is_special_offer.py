from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0004_product_video_url'),
    ]

    operations = [
        migrations.AddField(
            model_name='product',
            name='is_special_offer',
            field=models.BooleanField(default=False, verbose_name='عرض خاص'),
        ),
    ]
