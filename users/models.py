from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings
import math
import re

# Helper function to parse POINT(lon lat) string
def parse_wkt_point(wkt_str):
    if not wkt_str:
        return None
    # Match both formats like "POINT (73.0289 33.6896)" or "SRID=4326;POINT (73.0289 33.6896)"
    match = re.search(r'POINT\s*\(\s*([\d\.-]+)\s+([\d\.-]+)\s*\)', str(wkt_str), re.IGNORECASE)
    if match:
        return float(match.group(1)), float(match.group(2))
    return None

# Haversine distance in km
def calculate_haversine(p1, p2):
    coord1 = parse_wkt_point(p1)
    coord2 = parse_wkt_point(p2)
    if not coord1 or not coord2:
        return 0.0
    lon1, lat1 = coord1
    lon2, lat2 = coord2
    R = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi/2.0)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dlambda/2.0)**2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 3)

class CustomUser(AbstractUser):
    USER_TYPE_CHOICES = [
        ('CHEF', 'Home Chef'),
        ('BUYER', 'Food Buyer'),
        ('BOTH', 'Chef & Buyer'),
    ]
    GENDER_CHOICES = [
        ('MALE', 'Male'),
        ('FEMALE', 'Female'),
        ('UNSPECIFIED', 'Prefer not to say'),
    ]
    
    phone_number = models.CharField(max_length=15, unique=True, db_index=True)
    is_cnic_verified = models.BooleanField(default=False)
    cnic_number = models.CharField(max_length=15, blank=True, null=True)
    gender = models.CharField(max_length=15, choices=GENDER_CHOICES, default='UNSPECIFIED')
    user_type = models.CharField(max_length=10, choices=USER_TYPE_CHOICES, default='BOTH')

    REQUIRED_FIELDS = ['phone_number']

    def __str__(self):
        return f"{self.username} ({self.get_user_type_display()})"


class ProfileManager(models.Manager):
    def get_within_radius(self, center_point, radius_km):
        if getattr(settings, 'USE_GIS', False):
            from django.contrib.gis.measure import D
            return self.filter(location__distance_lte=(center_point, D(km=radius_km)))
        else:
            all_profiles = self.all()
            matching_ids = []
            for profile in all_profiles:
                if profile.location:
                    dist = calculate_haversine(center_point, profile.location)
                    if dist <= radius_km:
                        matching_ids.append(profile.id)
            return self.filter(id__in=matching_ids)


class Country(models.Model):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=2, unique=True)

    class Meta:
        verbose_name_plural = 'countries'
        ordering = ['name']

    def __str__(self):
        return self.name


class City(models.Model):
    name = models.CharField(max_length=100, db_index=True)
    name_ascii = models.CharField(max_length=100, db_index=True)
    country = models.ForeignKey(Country, on_delete=models.CASCADE, related_name='cities', null=True)

    class Meta:
        verbose_name_plural = 'cities'
        ordering = ['name_ascii']

    def __str__(self):
        return f"{self.name}, {self.country.name if self.country else ''}"


# Set base model and location field dynamically based on GIS availability
if getattr(settings, 'USE_GIS', False):
    from django.contrib.gis.db import models as gis_models
    BaseProfileModel = gis_models.Model
    location_field = gis_models.PointField(geography=True, spatial_index=True, blank=True, null=True)
else:
    BaseProfileModel = models.Model
    location_field = models.CharField(max_length=100, blank=True, null=True, help_text="Stored as POINT(longitude latitude)")

class Profile(BaseProfileModel):
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='profile')
    location = location_field
    address_text = models.CharField(max_length=255, blank=True, null=True, help_text="Approximate street block / sector")
    country = models.ForeignKey(Country, on_delete=models.SET_NULL, null=True, blank=True, related_name='profiles')
    city = models.ForeignKey(City, on_delete=models.SET_NULL, null=True, blank=True, related_name='profiles')
    
    # Ratings metrics
    average_hygiene_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    average_accuracy_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    average_courtesy_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    
    objects = ProfileManager()

    def __str__(self):
        return f"Profile of {self.user.username}"


class CnicVerification(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='cnic_verifications')
    image = models.ImageField(upload_to='cnic/%Y/%m/%d/')
    detected_gender = models.CharField(max_length=10, blank=True, null=True)
    raw_text = models.TextField(blank=True, help_text="Full OCR extracted text")
    confidence = models.FloatField(default=0.0, help_text="OCR confidence score")
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} CNIC verification ({'verified' if self.is_verified else 'failed'})"

