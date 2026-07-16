from rest_framework import serializers
from orders.models import Order, Rating, SwapRequest
from meals.models import Meal
from meals.serializers import MealSerializer
from users.serializers import CustomUserSerializer


class RatingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rating
        fields = ['id', 'hygiene_score', 'accuracy_score', 'courtesy_score', 'review_text', 'created_at']
        read_only_fields = ['created_at']


class OrderSerializer(serializers.ModelSerializer):
    meal = MealSerializer(read_only=True)
    meal_id = serializers.PrimaryKeyRelatedField(
        write_only=True,
        source='meal',
        queryset=Meal.objects.all()
    )
    buyer = CustomUserSerializer(read_only=True)
    rating = RatingSerializer(read_only=True)
    radius = serializers.FloatField(write_only=True, required=False)

    class Meta:
        model = Order
        fields = [
            'id', 'buyer', 'meal', 'meal_id', 'quantity',
            'total_price', 'pricing_mode', 'status', 'delivery_type',
            'distance_km', 'rating', 'radius', 'created_at', 'updated_at'
        ]
        read_only_fields = ['total_price', 'pricing_mode', 'distance_km', 'status', 'created_at', 'updated_at']

    def create(self, validated_data):
        validated_data.pop('radius', None)
        return super().create(validated_data)

    def validate(self, attrs):
        meal = attrs.get('meal')
        quantity = attrs.get('quantity', 1)
        if meal and quantity > meal.portions_available:
            raise serializers.ValidationError(
                {"quantity": f"Only {meal.portions_available} portion(s) available."}
            )
        return attrs


class OrderStatusSerializer(serializers.Serializer):
    """Used only for PATCH /api/orders/<id>/status/"""
    ALLOWED = ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED']
    status = serializers.ChoiceField(choices=ALLOWED)


class SwapRequestSerializer(serializers.ModelSerializer):
    requester = CustomUserSerializer(read_only=True)
    target_meal = MealSerializer(read_only=True)
    target_meal_id = serializers.PrimaryKeyRelatedField(
        write_only=True,
        source='target_meal',
        queryset=Meal.objects.filter(pricing_mode='SWAP', portions_available__gt=0)
    )
    offered_meal = MealSerializer(read_only=True)
    offered_meal_id = serializers.PrimaryKeyRelatedField(
        write_only=True,
        source='offered_meal',
        queryset=Meal.objects.filter(chef__user_type__in=['CHEF', 'BOTH']),
        required=False,
        allow_null=True
    )

    lat = serializers.FloatField(write_only=True, required=False)
    lon = serializers.FloatField(write_only=True, required=False)

    class Meta:
        model = SwapRequest
        fields = [
            'id', 'requester', 'target_meal', 'target_meal_id',
            'offer_description', 'offered_meal', 'offered_meal_id',
            'status', 'lat', 'lon', 'created_at', 'updated_at'
        ]
        read_only_fields = ['requester', 'status', 'created_at', 'updated_at']

    def validate(self, attrs):
        target_meal = attrs.get('target_meal')
        if target_meal and target_meal.chef == self.context['request'].user:
            raise serializers.ValidationError("You cannot swap for your own meal.")
        return attrs
