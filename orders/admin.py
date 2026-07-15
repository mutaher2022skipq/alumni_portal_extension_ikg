from django.contrib import admin
from .models import Order, Rating, SwapRequest


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'buyer', 'meal', 'quantity', 'total_price', 'status', 'created_at')
    list_filter = ('status', 'pricing_mode', 'delivery_type')
    search_fields = ('buyer__username', 'meal__title')


@admin.register(Rating)
class RatingAdmin(admin.ModelAdmin):
    list_display = ('order', 'hygiene_score', 'accuracy_score', 'courtesy_score', 'created_at')


@admin.register(SwapRequest)
class SwapRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'requester', 'target_meal', 'status', 'created_at')
    list_filter = ('status',)
    search_fields = ('requester__username', 'target_meal__title')
