from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from django.conf import settings
from rest_framework.exceptions import ValidationError, PermissionDenied
from meals.models import Meal
from meals.serializers import MealSerializer
from users.models import Profile, calculate_haversine


class ReadOnly(permissions.BasePermission):
    """Allow unauthenticated GET/HEAD/OPTIONS; require auth for mutations."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_authenticated


class MealPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 50


class MealListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/meals/  -> Discovery feed: filter by location radius, pricing mode.
    POST /api/meals/  -> Create a new meal listing (chef role).

    Query params for GET:
        lat  : float - Buyer's current latitude  (required for spatial filter)
        lon  : float - Buyer's current longitude (required for spatial filter)
        radius : float - Search radius in km (default: 1.5)
        mode   : str  - 'all' | 'cash' | 'credit' (default: 'all')
    """
    serializer_class = MealSerializer
    permission_classes = [ReadOnly]
    pagination_class = MealPagination

    def get_queryset(self):
        lat = self.request.query_params.get('lat')
        lon = self.request.query_params.get('lon')
        city_id = self.request.query_params.get('city_id')

        try:
            radius = float(self.request.query_params.get('radius', 1.5))
        except ValueError:
            raise ValidationError({'radius': 'Radius must be a number.'})
        if not 0 < radius <= 25:
            raise ValidationError({'radius': 'Radius must be between 0 and 25 km.'})
        mode = self.request.query_params.get('mode', 'all').upper()
        mine = self.request.query_params.get('mine', '').lower() == 'true'

        qs = Meal.objects.select_related('chef').filter(
            chef__profile__isnull=False
        )
        if mine:
            return qs.filter(chef=self.request.user).order_by('-created_at')
        qs = qs.filter(portions_available__gt=0)

        if mode in ('CASH', 'CREDIT', 'SWAP'):
            qs = qs.filter(pricing_mode=mode)
        elif mode == 'MARKETPLACE':
            qs = qs.exclude(pricing_mode='SWAP')

        # Filter by same city
        if city_id:
            try:
                qs = qs.filter(chef__profile__city_id=int(city_id))
            except (ValueError, TypeError):
                pass

        return qs

    def perform_create(self, serializer):
        if self.request.user.user_type not in ('CHEF', 'BOTH'):
            raise PermissionDenied('Your account is not enabled for publishing meals.')
        serializer.save(chef=self.request.user)


class MealDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/meals/<id>/ -> Retrieve a single meal.
    PUT    /api/meals/<id>/ -> Update meal (chef only).
    DELETE /api/meals/<id>/ -> Delete meal (chef only).
    """
    serializer_class = MealSerializer
    permission_classes = [ReadOnly]

    def get_queryset(self):
        return Meal.objects.select_related('chef').all()

    def perform_update(self, serializer):
        if serializer.instance.chef != self.request.user:
            raise PermissionDenied("You can only edit your own meal listings.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.chef != self.request.user:
            raise PermissionDenied("You can only delete your own meal listings.")
        instance.delete()


class NearbySwapListView(generics.ListAPIView):
    """
    GET /api/food-swaps/?lat=33.6844&lon=73.0479

    Returns SWAP-mode meals within the requested radius (max 1.5 km)
    of the user's GPS location. Requires lat/lon query params.
    """
    serializer_class = MealSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = MealPagination
    MAX_SWAP_RADIUS_KM = 1.5

    def get_queryset(self):
        lat = self.request.query_params.get('lat')
        lon = self.request.query_params.get('lon')

        if not lat or not lon:
            raise ValidationError({'detail': 'Latitude and longitude are required.'})

        try:
            lat_f = float(lat)
            lon_f = float(lon)
            radius = float(self.request.query_params.get('radius', self.MAX_SWAP_RADIUS_KM))
            radius = min(radius, self.MAX_SWAP_RADIUS_KM)
        except (ValueError, TypeError):
            raise ValidationError({'detail': 'Invalid latitude or longitude.'})

        qs = Meal.objects.select_related('chef').filter(
            chef__profile__isnull=False,
            pricing_mode='SWAP',
            portions_available__gt=0,
        )

        if getattr(settings, 'USE_GIS', False):
            from django.contrib.gis.geos import Point
            from django.contrib.gis.measure import D
            buyer_point = Point(lon_f, lat_f, srid=4326)
            nearby_profiles = Profile.objects.filter(
                location__distance_lte=(buyer_point, D(km=radius))
            )
            nearby_chef_ids = nearby_profiles.values_list('user_id', flat=True)
            qs = qs.filter(chef__id__in=nearby_chef_ids)
        else:
            buyer_point = f"POINT({lon_f} {lat_f})"
            all_profiles = Profile.objects.filter(user__isnull=False)
            nearby_chef_ids = []
            for profile in all_profiles:
                if profile.location:
                    dist = calculate_haversine(buyer_point, profile.location)
                    if dist <= radius:
                        nearby_chef_ids.append(profile.user_id)
            qs = qs.filter(chef__id__in=nearby_chef_ids)

        return qs
