from django.urls import path
from users.views import RegisterView, MyProfileView, VerifyCnicView, CountryListView, CityAutocompleteView

app_name = 'users'

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('profile/', MyProfileView.as_view(), name='profile'),
    path('verify-cnic/', VerifyCnicView.as_view(), name='verify_cnic'),
    path('countries/', CountryListView.as_view(), name='countries'),
    path('cities/', CityAutocompleteView.as_view(), name='cities'),
]
