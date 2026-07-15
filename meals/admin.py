from django.contrib import admin
from .models import Meal


@admin.register(Meal)
class MealAdmin(admin.ModelAdmin):
    list_display = ('title', 'chef', 'pricing_mode', 'price', 'portions_available', 'is_preorder', 'created_at')
    list_filter = ('pricing_mode', 'is_preorder')
    search_fields = ('title', 'chef__username')
