from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def seed_country(apps, schema_editor):
    Country = apps.get_model('users', 'Country')
    Country.objects.get_or_create(code='PK', defaults={'name': 'Pakistan'})


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0003_city_profile_city_profile_country'),
    ]

    operations = [
        migrations.CreateModel(
            name='Country',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100, unique=True)),
                ('code', models.CharField(max_length=2, unique=True)),
            ],
            options={
                'verbose_name_plural': 'countries',
                'ordering': ['name'],
            },
        ),
        migrations.AddField(
            model_name='city',
            name='country',
            field=models.ForeignKey(null=True, on_delete=django.db.models.deletion.CASCADE, related_name='cities', to='users.country'),
        ),
        migrations.RunPython(seed_country, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name='profile',
            name='country',
        ),
        migrations.AddField(
            model_name='profile',
            name='country',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='profiles', to='users.country'),
        ),
    ]
