"""
Integration tests for all API endpoints:
- User registration and JWT login
- Profile update with location
- Meal creation and discovery feed
- Order placement with credit escrow
- Order status update (chef), rating (buyer)
- Wallet balance and credit purchase
"""
from decimal import Decimal
from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework import status
from users.models import Profile
from meals.models import Meal
from orders.models import Order
from wallet.models import Wallet

User = get_user_model()

# Helper: conditional Point class
if getattr(settings, 'USE_GIS', False):
    from django.contrib.gis.geos import Point
else:
    class Point:
        def __init__(self, x, y, srid=4326):
            self.x = x
            self.y = y
        def __str__(self):
            return f"POINT({self.x} {self.y})"


class UserRegistrationAPITest(APITestCase):
    def test_register_user(self):
        resp = self.client.post('/api/users/register/', {
            'username': 'testchef',
            'phone_number': '+923001112233',
            'user_type': 'CHEF',
            'password': 'test@1234'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', resp.data)
        self.assertIn('refresh', resp.data)
        self.assertEqual(resp.data['user']['username'], 'testchef')


class AuthTokenAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='navid',
            phone_number='+923007654321',
            password='pass@1234'
        )

    def test_obtain_token(self):
        resp = self.client.post('/api/token/', {
            'username': 'navid',
            'password': 'pass@1234'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('access', resp.data)

    def test_invalid_credentials(self):
        resp = self.client.post('/api/token/', {
            'username': 'navid',
            'password': 'wrongpass'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)


class ProfileAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='navid',
            phone_number='+923007654321',
            password='pass@1234'
        )
        self.client.force_authenticate(user=self.user)

    def test_get_profile(self):
        resp = self.client.get('/api/users/profile/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_update_profile_location(self):
        resp = self.client.patch('/api/users/profile/', {
            'coordinates': [73.0289, 33.6896],
            'address_text': 'Sector G-9/2, Islamabad'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['address_text'], 'Sector G-9/2, Islamabad')
        self.assertIsNotNone(resp.data['location'])


class MealAPITest(APITestCase):
    def setUp(self):
        self.chef = User.objects.create_user(
            username='chef_ayesha',
            phone_number='+923001234567',
            password='pass@1234',
            user_type='CHEF'
        )
        self.buyer = User.objects.create_user(
            username='buyer_navid',
            phone_number='+923007654321',
            password='pass@1234',
            user_type='BUYER'
        )
        # Set chef's location
        Profile.objects.create(
            user=self.chef,
            location=str(Point(73.0289, 33.6896)),
            address_text="Sector G-9/2, Islamabad"
        )
        # Set buyer's location ~500m away
        Profile.objects.create(
            user=self.buyer,
            location=str(Point(73.0340, 33.6910)),
            address_text="Sector G-9/4, Islamabad"
        )

    def test_create_meal(self):
        self.client.force_authenticate(user=self.chef)
        resp = self.client.post('/api/meals/', {
            'title': 'Karahi Gosht',
            'description': 'Homemade spicy Karahi',
            'pricing_mode': 'CASH',
            'price': '350.00',
            'portions_available': 5,
            'is_preorder': False
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['chef']['username'], 'chef_ayesha')

    def test_discovery_feed_with_location_filter(self):
        # Create a meal by chef
        Meal.objects.create(
            chef=self.chef,
            title='Aloo Paratha',
            description='Fresh homemade parathas',
            pricing_mode='CASH',
            price='100.00',
            portions_available=3
        )
        # Buyer queries feed with their own location
        self.client.force_authenticate(user=self.buyer)
        resp = self.client.get('/api/meals/', {
            'lat': '33.6910',
            'lon': '73.0340',
            'radius': '1.5',
            'mode': 'cash'
        })
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)
        self.assertEqual(resp.data[0]['title'], 'Aloo Paratha')


class WalletAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='navid',
            phone_number='+923007654321',
            password='pass@1234'
        )
        self.client.force_authenticate(user=self.user)

    def test_get_wallet(self):
        resp = self.client.get('/api/wallet/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('balance', resp.data)

    def test_buy_credits(self):
        resp = self.client.post('/api/wallet/buy/', {
            'amount_pkr': 1500,
            'reference': 'EP_TEST_001'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        # 1500 PKR / 150 per credit = 10 credits
        self.assertEqual(resp.data['credits_purchased'], '10.00')

    def test_cashout_credits(self):
        # First buy credits
        Wallet.adjust_balance(self.user, Decimal('10.00'), 'BUY_CREDITS', 'SETUP')
        # Then cashout
        resp = self.client.post('/api/wallet/cashout/', {'credits': 5}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        # 5 credits * 150 PKR = 750 PKR
        self.assertEqual(resp.data['pkr_equivalent'], '750.00')


class OrderAPITest(APITestCase):
    def setUp(self):
        self.chef = User.objects.create_user(
            username='chef_ayesha',
            phone_number='+923001234567',
            password='pass@1234',
            user_type='CHEF'
        )
        self.buyer = User.objects.create_user(
            username='buyer_navid',
            phone_number='+923007654321',
            password='pass@1234',
            user_type='BUYER'
        )
        Profile.objects.create(user=self.chef, location=str(Point(73.0289, 33.6896)))
        Profile.objects.create(user=self.buyer, location=str(Point(73.0340, 33.6910)))
        Wallet.adjust_balance(self.buyer, Decimal('20.00'), 'BUY_CREDITS', 'SETUP')
        self.meal = Meal.objects.create(
            chef=self.chef,
            title='Chicken Biryani',
            description='Best biryani in town',
            pricing_mode='CREDIT',
            price=Decimal('2.00'),
            portions_available=5
        )

    def test_place_credit_order(self):
        self.client.force_authenticate(user=self.buyer)
        resp = self.client.post('/api/orders/', {
            'meal_id': self.meal.id,
            'quantity': 2,
            'delivery_type': 'SELF_PICKUP'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        # Verify credits were escrowed (deducted)
        wallet = Wallet.objects.get(user=self.buyer)
        self.assertEqual(wallet.balance, Decimal('16.00'))  # 20 - 4 credits

    def test_order_status_update_by_chef(self):
        # Place order first
        order = Order.objects.create(
            buyer=self.buyer,
            meal=self.meal,
            quantity=1
        )
        # Manually deduct credits
        Wallet.adjust_balance(self.buyer, -Decimal('2.00'), 'SWAP_SPEND', f'ESCROW_ORDER_{order.id}')

        self.client.force_authenticate(user=self.chef)
        resp = self.client.patch(f'/api/orders/{order.id}/status/', {
            'status': 'COMPLETED'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        # Chef should have received credits
        chef_wallet = Wallet.objects.get(user=self.chef)
        self.assertEqual(chef_wallet.balance, Decimal('2.00'))

    def test_rate_completed_order(self):
        order = Order.objects.create(buyer=self.buyer, meal=self.meal, quantity=1)
        # Mark completed via update_status (which triggers credit transfer)
        Wallet.adjust_balance(self.buyer, -Decimal('2.00'), 'SWAP_SPEND', 'ESCROW')
        order.update_status('COMPLETED')

        self.client.force_authenticate(user=self.buyer)
        resp = self.client.post(f'/api/orders/{order.id}/rate/', {
            'hygiene_score': 5,
            'accuracy_score': 4,
            'courtesy_score': 5,
            'review_text': 'Amazing biryani!'
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['hygiene_score'], 5)
