from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from meals.models import Meal
from wallet.models import Wallet

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed the database with sample data for development and testing'

    def handle(self, *args, **options):
        if User.objects.count() > 1:
            self.stdout.write(self.style.WARNING('Database already has users. Skipping seed.'))
            return

        self.stdout.write('Seeding sample data...')

        with transaction.atomic():
            chef1 = User.objects.create_user(
                username='alia.kitchen', password='testpass123',
                phone_number='0300-1111111', user_type='CHEF'
            )
            chef2 = User.objects.create_user(
                username='baker.bhai', password='testpass123',
                phone_number='0300-2222222', user_type='CHEF'
            )
            buyer1 = User.objects.create_user(
                username='foodie.fatima', password='testpass123',
                phone_number='0300-3333333', user_type='BUYER'
            )

            Wallet.objects.get_or_create(user=chef1)
            Wallet.objects.get_or_create(user=chef2)
            Wallet.objects.get_or_create(user=buyer1)

        with transaction.atomic():
            for chef in [chef1, chef2]:
                chef.profile.address_text = 'Sector G-9, Islamabad'
                chef.profile.save()

            meals_data = [
                dict(chef=chef1, title='Chicken Biryani', description='Aromatic basmati rice with tender chicken, slow-cooked with 12 spices. Serves 2.', pricing_mode='CASH', price=350, portions_available=5),
                dict(chef=chef1, title='Daal Chawal', description='Comfort food classic — yellow lentils with cumin tempering, steamed rice, & salad.', pricing_mode='CREDIT', price=2, portions_available=8),
                dict(chef=chef1, title='Homemade Kebab Wraps', description='3 spicy seekh kebabs in fresh paratha with chutney & onions.', pricing_mode='SWAP', price=0, portions_available=3, wanted_in_exchange='Any homemade dessert or 2 portions of biryani'),
                dict(chef=chef2, title='Aloo Paratha', description='Stuffed potato parathas with butter & yogurt. Perfect breakfast!', pricing_mode='CASH', price=150, portions_available=6, is_preorder=True, available_at='2026-07-12 08:00:00+05'),
                dict(chef=chef2, title='Gajar Halwa', description='Traditional carrot halwa slow-cooked with khoya & dry fruits. 500g box.', pricing_mode='CREDIT', price=3, portions_available=4),
                dict(chef=chef2, title='Vegetable Pulao', description='Fragrant rice with mixed vegetables, served with raita.', pricing_mode='CASH', price=250, portions_available=10),
            ]

            for data in meals_data:
                Meal.objects.create(**data)

        self.stdout.write(self.style.SUCCESS(
            f'Seeded: {User.objects.count()} users, {Meal.objects.count()} meals'
        ))
