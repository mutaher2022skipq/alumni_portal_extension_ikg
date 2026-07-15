import logging
from django.db import models, transaction
from django.conf import settings
from django.core.exceptions import ValidationError
from meals.models import Meal

logger = logging.getLogger('orders')


class Order(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending Approval'),
        ('ACCEPTED', 'Accepted'),
        ('PREPARING', 'Preparing'),
        ('READY', 'Ready for Pickup/Delivery'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    DELIVERY_TYPE_CHOICES = [
        ('SELF_PICKUP', 'Self-Pickup'),
        ('WALKING_DELIVERY', 'Walking Delivery'),
    ]

    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='purchased_orders'
    )
    meal = models.ForeignKey(
        Meal,
        on_delete=models.CASCADE,
        related_name='orders'
    )
    quantity = models.PositiveIntegerField(default=1)
    total_price = models.DecimalField(max_digits=10, decimal_places=2, editable=False)
    pricing_mode = models.CharField(max_length=10, editable=False)

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default='PENDING'
    )
    delivery_type = models.CharField(
        max_length=20,
        choices=DELIVERY_TYPE_CHOICES,
        default='SELF_PICKUP'
    )

    distance_km = models.FloatField(
        blank=True,
        null=True,
        help_text="Calculated distance between buyer and chef (km)"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Order #{self.id} - {self.quantity}x {self.meal.title} ({self.status})"

    def save(self, *args, **kwargs):
        is_new = self.id is None
        if is_new:
            if self.meal.pricing_mode == 'SWAP':
                self.total_price = 0
                self.pricing_mode = 'SWAP'
            else:
                self.total_price = self.meal.price * self.quantity
                self.pricing_mode = self.meal.pricing_mode

            try:
                buyer_profile = self.buyer.profile
                chef_profile = self.meal.chef.profile
                if buyer_profile.location and chef_profile.location:
                    if getattr(settings, 'USE_GIS', False):
                        distance_in_meters = buyer_profile.location.distance(chef_profile.location)
                        self.distance_km = round(distance_in_meters / 1000.0, 3)
                    else:
                        from users.models import calculate_haversine
                        self.distance_km = calculate_haversine(buyer_profile.location, chef_profile.location)
            except Exception:
                self.distance_km = 0.0

        super().save(*args, **kwargs)

    @transaction.atomic
    def update_status(self, new_status):
        old_status = self.status
        if old_status == new_status:
            return

        allowed_transitions = {
            'PENDING': {'ACCEPTED', 'COMPLETED', 'CANCELLED'},
            'ACCEPTED': {'PREPARING', 'CANCELLED'},
            'PREPARING': {'READY'},
            'READY': {'COMPLETED'},
            'COMPLETED': set(),
            'CANCELLED': set(),
        }
        if new_status not in allowed_transitions.get(old_status, set()):
            raise ValidationError(f'Cannot change an order from {old_status} to {new_status}.')

        self.status = new_status
        self.save()

        if self.pricing_mode == 'CREDIT':
            from wallet.models import Wallet

            if new_status == 'COMPLETED':
                logger.info(f"Order #{self.id} completed. Awarding {self.total_price} credits to chef {self.meal.chef.username}")
                Wallet.adjust_balance(
                    user=self.meal.chef,
                    amount=self.total_price,
                    transaction_type='SWAP_EARN',
                    reference=f"ORDER_{self.id}"
                )

            elif new_status == 'CANCELLED':
                logger.info(f"Order #{self.id} cancelled. Refunding {self.total_price} credits to buyer {self.buyer.username}")
                Wallet.adjust_balance(
                    user=self.buyer,
                    amount=self.total_price,
                    transaction_type='REFUND',
                    reference=f"REFUND_ORDER_{self.id}"
                )

        elif self.pricing_mode == 'CASH':
            from wallet.models import Wallet

            if new_status == 'COMPLETED':
                logger.info(f"Order #{self.id} completed. Awarding Rs {self.total_price} cash to chef {self.meal.chef.username}")
                Wallet.adjust_balance(
                    user=self.meal.chef,
                    amount=self.total_price,
                    transaction_type='CASH_EARN',
                    reference=f"ORDER_{self.id}",
                    is_cash=True
                )

            elif new_status == 'CANCELLED':
                logger.info(f"Order #{self.id} cancelled. No cash refund needed for buyer {self.buyer.username}")

        if new_status == 'CANCELLED':
            Meal.objects.filter(pk=self.meal_id).update(
                portions_available=models.F('portions_available') + self.quantity
            )
            logger.info(f"Order #{self.id} cancelled. Returned {self.quantity} portions to meal #{self.meal_id}")


class Rating(models.Model):
    order = models.OneToOneField(
        Order,
        on_delete=models.CASCADE,
        related_name='rating'
    )
    hygiene_score = models.PositiveSmallIntegerField(
        choices=[(i, str(i)) for i in range(1, 6)],
        help_text="Hygiene standard score"
    )
    accuracy_score = models.PositiveSmallIntegerField(
        choices=[(i, str(i)) for i in range(1, 6)],
        help_text="Meal portion accuracy and description score"
    )
    courtesy_score = models.PositiveSmallIntegerField(
        choices=[(i, str(i)) for i in range(1, 6)],
        help_text="Neighborhood courteousness score"
    )
    review_text = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Rating for Order #{self.order.id}"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        chef = self.order.meal.chef
        agg = Rating.objects.filter(order__meal__chef=chef).aggregate(
            hygiene=models.Avg('hygiene_score'),
            accuracy=models.Avg('accuracy_score'),
            courtesy=models.Avg('courtesy_score'),
        )
        chef.profile.average_hygiene_rating = agg['hygiene'] or 0
        chef.profile.average_accuracy_rating = agg['accuracy'] or 0
        chef.profile.average_courtesy_rating = agg['courtesy'] or 0
        chef.profile.save()


class SwapRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('DECLINED', 'Declined'),
        ('CANCELLED', 'Cancelled'),
    ]

    # The meal the requester wants to claim
    target_meal = models.ForeignKey(
        'meals.Meal',
        on_delete=models.CASCADE,
        related_name='swap_requests'
    )
    # The user making the swap offer
    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='sent_swap_requests'
    )
    # What the requester is offering in return (optional text description)
    offer_description = models.TextField(
        blank=True,
        null=True,
        help_text="What dish or item you're offering in exchange"
    )
    # If the requester creates a meal listing for what they're offering, link it
    offered_meal = models.ForeignKey(
        'meals.Meal',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='received_swap_requests'
    )
    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='PENDING'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Swap: {self.requester.username} wants {self.target_meal.title}"

    @transaction.atomic
    def accept(self):
        if self.status != 'PENDING':
            raise ValidationError('Swap request is not pending.')

        from wallet.models import Wallet

        # Create orders for both sides (swap: each gets the other's meal)
        # Requester gets the target meal (for free / 0 credits - it's a swap)
        order_for_requester = Order.objects.create(
            buyer=self.requester,
            meal=self.target_meal,
            quantity=1,
            total_price=0,
            pricing_mode='SWAP',
            status='ACCEPTED',
            delivery_type='SELF_PICKUP'
        )

        # If the requester offered a meal, the target chef gets it too
        order_for_chef = None
        if self.offered_meal:
            order_for_chef = Order.objects.create(
                buyer=self.target_meal.chef,
                meal=self.offered_meal,
                quantity=1,
                total_price=0,
                pricing_mode='SWAP',
                status='ACCEPTED',
                delivery_type='SELF_PICKUP'
            )

        self.status = 'ACCEPTED'
        self.save()

        # Reduce portions on both meals
        Meal.objects.filter(pk=self.target_meal_id).update(
            portions_available=models.F('portions_available') - 1
        )
        if self.offered_meal:
            Meal.objects.filter(pk=self.offered_meal_id).update(
                portions_available=models.F('portions_available') - 1
            )

        logger.info(
            f"Swap #{self.id} accepted: {self.requester.username} + "
            f"{self.target_meal.chef.username} swapped meals"
        )
        return order_for_requester, order_for_chef

    def decline(self):
        if self.status != 'PENDING':
            raise ValidationError('Swap request is not pending.')
        self.status = 'DECLINED'
        self.save()
        logger.info(f"Swap #{self.id} declined by {self.target_meal.chef.username}")
