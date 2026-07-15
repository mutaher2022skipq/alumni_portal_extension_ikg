from django.urls import path
from orders.views import OrderListCreateView, OrderDetailView, OrderStatusUpdateView, OrderRatingView, SwapRequestListCreateView, SwapRequestActionView

app_name = 'orders'

urlpatterns = [
    path('', OrderListCreateView.as_view(), name='order-list-create'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    path('<int:pk>/status/', OrderStatusUpdateView.as_view(), name='order-status-update'),
    path('<int:pk>/rate/', OrderRatingView.as_view(), name='order-rate'),
    path('swaps/', SwapRequestListCreateView.as_view(), name='swap-list-create'),
    path('swaps/<int:pk>/<str:action>/', SwapRequestActionView.as_view(), name='swap-action'),
]
