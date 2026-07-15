from rest_framework import serializers
from users.models import CustomUser, Profile, Country, City, CnicVerification, parse_wkt_point


class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = ['id', 'name', 'code']


class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ['id', 'name', 'country_id']


class CustomUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'phone_number', 'user_type', 'is_cnic_verified', 'cnic_number', 'gender']
        read_only_fields = ['is_cnic_verified', 'cnic_number', 'gender']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    country_id = serializers.IntegerField(required=False, allow_null=True)
    city_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = CustomUser
        fields = ['username', 'password', 'phone_number', 'user_type', 'country_id', 'city_id']

    def validate(self, attrs):
        import re
        phone = attrs.get('phone_number')
        if phone:
            normalized = re.sub(r'^\+92|^0|[^0-9]', '', phone)
            if len(normalized) < 10:
                raise serializers.ValidationError({'phone_number': 'Phone number must be at least 10 digits.'})
            attrs['phone_number'] = normalized
            instance_pk = getattr(self.instance, 'pk', None)
            for user in CustomUser.objects.exclude(pk=instance_pk).iterator():
                existing_norm = re.sub(r'^\+92|^0|[^0-9]', '', user.phone_number)
                if normalized == existing_norm:
                    raise serializers.ValidationError(
                        {'phone_number': 'user with this phone number already exists.'}
                    )
        return attrs

    def create(self, validated_data):
        country_id = validated_data.pop('country_id', None)
        city_id = validated_data.pop('city_id', None)
        password = validated_data.pop('password')
        user = CustomUser(**validated_data)
        user.set_password(password)
        user.save()
        Profile.objects.create(user=user, country_id=country_id, city_id=city_id)
        return user


class ProfileSerializer(serializers.ModelSerializer):
    user = CustomUserSerializer(read_only=True)
    country_name = serializers.SerializerMethodField()
    country_id = serializers.IntegerField(required=False, allow_null=True)
    city_name = serializers.SerializerMethodField()
    city_id = serializers.IntegerField(required=False, allow_null=True)
    coordinates = serializers.ListField(child=serializers.FloatField(), write_only=True, required=False, allow_null=True)
    latitude = serializers.SerializerMethodField()
    longitude = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ['id', 'user', 'address_text', 'country_name', 'country_id', 'city_name', 'city_id', 'coordinates',
                  'location', 'latitude', 'longitude',
                  'average_hygiene_rating', 'average_accuracy_rating', 'average_courtesy_rating']

    def get_country_name(self, obj):
        return obj.country.name if obj.country else None

    def get_city_name(self, obj):
        return obj.city.name if obj.city else None

    def get_latitude(self, obj):
        coords = parse_wkt_point(obj.location)
        return coords[1] if coords else None

    def get_longitude(self, obj):
        coords = parse_wkt_point(obj.location)
        return coords[0] if coords else None

    def update(self, instance, validated_data):
        import logging
        logger = logging.getLogger('users')
        coordinates = validated_data.pop('coordinates', None)
        if coordinates and len(coordinates) == 2:
            lon, lat = coordinates
            instance.location = f'POINT({lon} {lat})'
            logger.info(f'[SERIALIZER] set location to POINT({lon} {lat})')
        logger.info(f'[SERIALIZER] update with validated_data: {validated_data}')
        result = super().update(instance, validated_data)
        logger.info(f'[SERIALIZER] after save → location={instance.location}, city_id={instance.city_id}')
        return result


class CnicVerificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = CnicVerification
        fields = ['id', 'user', 'image', 'detected_gender', 'raw_text', 'confidence', 'is_verified', 'created_at']
        read_only_fields = ['user', 'detected_gender', 'raw_text', 'confidence', 'is_verified', 'created_at']
