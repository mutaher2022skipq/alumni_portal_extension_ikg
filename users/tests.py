from django.test import TestCase
from django.conf import settings
from django.contrib.auth import get_user_model
from users.models import Profile

# Conditional Point import/mock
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

class ProfileSpatialTestCase(TestCase):
    def setUp(self):
        # Create users
        self.chef_user = User.objects.create_user(
            username='chef_ayesha',
            phone_number='+923001234567',
            password='password123',
            user_type='CHEF'
        )
        self.buyer_user = User.objects.create_user(
            username='buyer_navid',
            phone_number='+923007654321',
            password='password123',
            user_type='BUYER'
        )

        # Center location (e.g. Sector G-9, Islamabad)
        # Point(longitude, latitude)
        self.g9_center = Point(73.0289, 33.6896, srid=4326)
        
        # Location 800m away (Within 1.5 km radius)
        self.g9_close = Point(73.0350, 33.6930, srid=4326)
        
        # Location 5 km away (Outside 1.5 km radius)
        self.i8_far = Point(73.0782, 33.6660, srid=4326)

        # Profiles
        self.chef_profile = Profile.objects.create(
            user=self.chef_user,
            location=self.g9_center,
            address_text="Sector G-9/2, Islamabad"
        )
        self.buyer_profile = Profile.objects.create(
            user=self.buyer_user,
            location=self.g9_close,
            address_text="Sector G-9/4, Islamabad"
        )

    def test_profile_creation(self):
        self.assertEqual(self.chef_profile.address_text, "Sector G-9/2, Islamabad")
        self.assertEqual(self.chef_profile.user.username, "chef_ayesha")

    def test_proximity_query(self):
        """
        Verify that we can filter profiles within 1.5 km
        """
        # Distance lookup using custom manager method get_within_radius
        nearby_profiles = Profile.objects.get_within_radius(self.g9_center, 1.5)
        
        # Should include both chef_profile and buyer_profile
        self.assertEqual(nearby_profiles.count(), 2)
        self.assertIn(self.chef_profile, nearby_profiles)
        self.assertIn(self.buyer_profile, nearby_profiles)

        # Let's create a profile that is far away
        far_user = User.objects.create_user(
            username='far_user',
            phone_number='+923009999999',
            password='password123'
        )
        far_profile = Profile.objects.create(
            user=far_user,
            location=self.i8_far,
            address_text="Sector I-8, Islamabad"
        )

        # Querying within 1.5 km should NOT include far_profile
        nearby_profiles_after = Profile.objects.get_within_radius(self.g9_center, 1.5)
        self.assertEqual(nearby_profiles_after.count(), 2)
        self.assertNotIn(far_profile, nearby_profiles_after)

