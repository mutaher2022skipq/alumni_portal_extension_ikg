from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('meals', '0002_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='meal',
            name='image',
            field=models.ImageField(blank=True, help_text='Optional meal photo (JPEG, PNG, or WebP).', null=True, upload_to='meals/%Y/%m/'),
        ),
    ]
