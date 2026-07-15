from django.urls import path
from meals.views import MealListCreateView, MealDetailView, NearbySwapListView

app_name = 'meals'

urlpatterns = [
    path('', MealListCreateView.as_view(), name='meal-list-create'),
    path('food-swaps/', NearbySwapListView.as_view(), name='nearby-swaps'),
    path('<int:pk>/', MealDetailView.as_view(), name='meal-detail'),
]
