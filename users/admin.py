from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, Profile


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('ikGhar account', {'fields': ('phone_number', 'user_type', 'is_cnic_verified', 'cnic_number')}),
    )
    list_display = ('username', 'phone_number', 'user_type', 'is_cnic_verified', 'is_staff')
    list_filter = ('user_type', 'is_cnic_verified', 'is_staff')


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'address_text', 'average_hygiene_rating', 'average_accuracy_rating', 'average_courtesy_rating')
    search_fields = ('user__username', 'address_text')
