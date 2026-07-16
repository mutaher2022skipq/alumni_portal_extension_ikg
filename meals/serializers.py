from rest_framework import serializers
from django.utils import timezone
from meals.models import Meal
from users.serializers import CustomUserSerializer

class MealSerializer(serializers.ModelSerializer):
    chef = CustomUserSerializer(read_only=True)
    image = serializers.SerializerMethodField()

    def get_image(self, obj):
        if obj.image:
            return obj.image.url
        return None

    class Meta:
        model = Meal
        fields = [
            'id', 'chef', 'title', 'description', 'image', 'pricing_mode',
            'price', 'portions_available', 'is_preorder', 'available_at',
            'wanted_in_exchange', 'created_at', 'updated_at'
        ]
        read_only_fields = ['chef', 'created_at', 'updated_at']

    def validate_image(self, image):
        if image.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Image must be 5 MB or smaller.')
        if image.content_type not in ('image/jpeg', 'image/png', 'image/webp'):
            raise serializers.ValidationError('Use a JPEG, PNG, or WebP image.')
        return image

    def validate(self, attrs):
        pricing_mode = attrs.get('pricing_mode', getattr(self.instance, 'pricing_mode', 'CASH'))
        is_preorder = attrs.get('is_preorder', getattr(self.instance, 'is_preorder', False))
        available_at = attrs.get('available_at', getattr(self.instance, 'available_at', None))

        if is_preorder and not available_at:
            raise serializers.ValidationError({"available_at": "This field is required for pre-orders."})
        if is_preorder and available_at and available_at <= timezone.now():
            raise serializers.ValidationError({"available_at": "Pre-order availability must be in the future."})

        if pricing_mode == 'SWAP':
            wanted_in_exchange = attrs.get('wanted_in_exchange', getattr(self.instance, 'wanted_in_exchange', ''))
            if not wanted_in_exchange:
                raise serializers.ValidationError(
                    {"wanted_in_exchange": "Please describe what you'd like in exchange for this swap."}
                )
        else:
            price = attrs.get('price', getattr(self.instance, 'price', 1))
            if price <= 0:
                raise serializers.ValidationError({"price": "Price must be greater than zero."})
            if price > 100000:
                raise serializers.ValidationError({"price": "Price cannot exceed 100,000."})

        return attrs
