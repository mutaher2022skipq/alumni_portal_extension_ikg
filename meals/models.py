from django.db import models
from django.conf import settings

class Meal(models.Model):
    PRICING_MODE_CHOICES = [
        ('CASH', 'Cash Mode (PKR)'),
        ('CREDIT', 'Credit Mode (Food Credits)'),
        ('SWAP', 'Swap / Barter (Trade for another dish)'),
    ]

    chef = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='meals'
    )
    title = models.CharField(max_length=100)
    description = models.TextField()
    image = models.ImageField(
        upload_to='meals/%Y/%m/',
        blank=True,
        null=True,
        help_text='Optional meal photo (JPEG, PNG, or WebP).'
    )
    pricing_mode = models.CharField(
        max_length=10,
        choices=PRICING_MODE_CHOICES,
        default='CASH'
    )
    # If CASH: price in PKR (e.g. 250 PKR). If CREDIT: typically 1 credit per portion.
    price = models.DecimalField(max_digits=8, decimal_places=2, default=1.00)
    portions_available = models.PositiveIntegerField(default=1)
    
    # Pre-order Architecture: chefs can list meals ahead of time
    is_preorder = models.BooleanField(default=False)
    available_at = models.DateTimeField(
        blank=True,
        null=True,
        help_text="Time when the meal will be ready (e.g., tomorrow at 2:00 PM)"
    )

    # Swap / Barter fields
    wanted_in_exchange = models.CharField(
        max_length=200,
        blank=True,
        null=True,
        help_text="For SWAP mode: what you'd like in return (e.g. '2 portions of kebab')"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} by {self.chef.username} ({self.get_pricing_mode_display()})"
