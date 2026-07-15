from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.tokens import RefreshToken
from django.db.models import Q
from users.models import Country, City, Profile, CustomUser, CnicVerification
from users.serializers import CountrySerializer, CitySerializer, CustomUserSerializer, RegisterSerializer, ProfileSerializer, CnicVerificationSerializer
from users.ocr_service import extract_gender_and_cnic


class CountryListView(generics.ListAPIView):
    queryset = Country.objects.all()
    serializer_class = CountrySerializer
    permission_classes = [permissions.AllowAny]


class CityAutocompleteView(generics.ListAPIView):
    serializer_class = CitySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = City.objects.all()
        q = self.request.query_params.get('q', '').strip()
        country_id = self.request.query_params.get('country_id')
        if q:
            qs = qs.filter(name__icontains=q)
        if country_id:
            qs = qs.filter(country_id=country_id)
        return qs[:20]


class RegisterView(generics.CreateAPIView):
    queryset = CustomUser.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': CustomUserSerializer(user).data,
        }, status=status.HTTP_201_CREATED)


class MyProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return Profile.objects.get_or_create(user=self.request.user)[0]


class VerifyCnicView(generics.CreateAPIView):
    serializer_class = CnicVerificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        verification = serializer.save(user=request.user)

        try:
            result = extract_gender_and_cnic(verification.image.path)
            gender = result.get('detected_gender')
            cnic_number = result.get('cnic_number')
            raw_text = result.get('raw_text', '')
            confidence = result.get('confidence', 0.0)
            is_verified = bool(gender or cnic_number)

            verification.detected_gender = gender
            verification.raw_text = raw_text
            verification.confidence = confidence
            verification.is_verified = is_verified
            verification.save()

            if is_verified:
                user = request.user
                if gender and gender.lower() in ['male', 'نر']:
                    user.gender = 'MALE'
                elif gender and gender.lower() in ['female', 'اناث']:
                    user.gender = 'FEMALE'
                if cnic_number:
                    user.cnic_number = cnic_number
                user.is_cnic_verified = True
                user.save()

            return Response({
                'message': 'Identity verified!' if is_verified else 'Could not detect CNIC. Try a clearer photo.',
                'is_verified': is_verified,
                'gender': gender,
                'confidence': confidence,
            })
        except Exception as e:
            verification.save()
            return Response({
                'message': str(e),
                'is_verified': False,
                'gender': None,
                'confidence': 0.0,
            })
