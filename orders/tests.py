from django.test import TestCase
from django.conf import settings
from django.contrib.auth import get_user_model
from users.models import Profile
from meals.models import Meal
from orders.models import Order, Rating
from wallet.models import Wallet

if getattr(settings, 'USE_GIS', False):
    from django.contrib.gis.geos import Point
else:
    class Point:
        def __init__(self, x, y, srid=4326):
            self.x = x
            self.y = y
        def __str__(self):
            return f"POINT({self.x} {self.y})"

User = get_user_model()

class OrderWorkflowTestCase(TestCase):
    def setUp(self):
        # Create Chef & Buyer
        self.chef = User.objects.create_user(
            username='chef_ayesha',
            phone_number='+923001234567',
            password='password123',
            user_type='CHEF'
        )
        self.buyer = User.objects.create_user(
            username='buyer_navid',
            phone_number='+923007654321',
            password='password123',
            user_type='BUYER'
        )

        # Profiles with locations (e.g. 500m apart)
        Profile.objects.create(user=self.chef, location=Point(73.0289, 33.6896, srid=4326))
        Profile.objects.create(user=self.buyer, location=Point(73.0340, 33.6910, srid=4326))

        # Create Credits Meal
        self.meal_credit = Meal.objects.create(
            chef=self.chef,
            title='Special Chicken Biryani',
            description='Authentic homemade chicken biryani',
            pricing_mode='CREDIT',
            price=2.00,  # 2 credits
            portions_available=5
        )

    def test_order_creation_autofill(self):
        order = Order.objects.create(
            buyer=self.buyer,
            meal=self.meal_credit,
            quantity=2,
            delivery_type='SELF_PICKUP'
        )

        self.assertEqual(order.pricing_mode, 'CREDIT')
        self.assertEqual(order.total_price, 4.00)  # 2 credits * 2 quantity
        self.assertIsNotNone(order.distance_km)
        self.assertGreater(order.distance_km, 0.0)

    def test_order_credit_escrow_workflow(self):
        # Setup buyer wallet with credits
        Wallet.adjust_balance(self.buyer, 10.00, 'BUY_CREDITS')

        order = Order.objects.create(
            buyer=self.buyer,
            meal=self.meal_credit,
            quantity=2,  # total 4 credits
            delivery_type='SELF_PICKUP'
        )

        # Buyer starts with 10.00 credits, order total is 4.00.
        # We manually deduct credits for order placement
        Wallet.adjust_balance(self.buyer, -order.total_price, 'SWAP_SPEND', f"ORDER_{order.id}")
        
        buyer_wallet = Wallet.objects.get(user=self.buyer)
        self.assertEqual(buyer_wallet.balance, 6.00)

        # Now transition order status to COMPLETED -> chef should receive credits
        order.update_status('COMPLETED')

        chef_wallet = Wallet.objects.get(user=self.chef)
        self.assertEqual(chef_wallet.balance, 4.00)

    def test_order_credit_refund_on_cancellation(self):
        # Setup buyer wallet with credits
        Wallet.adjust_balance(self.buyer, 5.00, 'BUY_CREDITS')

        order = Order.objects.create(
            buyer=self.buyer,
            meal=self.meal_credit,
            quantity=1,  # total 2 credits
            delivery_type='SELF_PICKUP'
        )

        # Deduct credits for order placement
        Wallet.adjust_balance(self.buyer, -order.total_price, 'SWAP_SPEND', f"ORDER_{order.id}")
        
        buyer_wallet = Wallet.objects.get(user=self.buyer)
        self.assertEqual(buyer_wallet.balance, 3.00)

        # Now cancel the order -> buyer should get a refund
        order.update_status('CANCELLED')

        buyer_wallet.refresh_from_db()
        self.assertEqual(buyer_wallet.balance, 5.00)  # Refunded 2 credits back to 5.00
