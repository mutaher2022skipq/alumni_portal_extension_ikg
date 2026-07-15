import logging
from decimal import Decimal
from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView
from rest_framework.response import Response
from orders.models import Order, Rating, SwapRequest
from orders.serializers import OrderSerializer, OrderStatusSerializer, RatingSerializer, SwapRequestSerializer
from wallet.models import Wallet
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from rest_framework.exceptions import ValidationError as DRFValidationError
from meals.models import Meal
from users.models import Profile, calculate_haversine

logger = logging.getLogger('orders')


class OrderPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 50


class OrderListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/orders/ -> List current user's orders (as buyer or chef).
    POST /api/orders/ -> Place a new order. Automatically reserves credits for CREDIT mode.
    """
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = OrderPagination

    def get_queryset(self):
        user = self.request.user
        return Order.objects.filter(Q(buyer=user) | Q(meal__chef=user)).select_related(
            'buyer', 'meal', 'meal__chef'
        ).order_by('-created_at')

    @transaction.atomic
    def perform_create(self, serializer):
        meal = Meal.objects.select_for_update().get(pk=serializer.validated_data['meal'].pk)
        quantity = serializer.validated_data.get('quantity', 1)
        total = Decimal(str(meal.price)) * Decimal(str(quantity))

        if meal.chef_id == self.request.user.id:
            raise DRFValidationError({'meal_id': 'You cannot order your own meal.'})
        if self.request.user.user_type not in ('BUYER', 'BOTH'):
            raise DRFValidationError({'detail': 'Your account is not enabled for ordering meals.'})
        if quantity > meal.portions_available:
            raise DRFValidationError({'quantity': f'Only {meal.portions_available} portion(s) available.'})
        if meal.pricing_mode == 'SWAP':
            raise DRFValidationError({'meal_id': 'This meal is for swap/barter only. Use the swap request feature.'})

        buyer_profile = Profile.objects.get(user=self.request.user)
        chef_profile = Profile.objects.get(user=meal.chef)

        if buyer_profile.city_id and chef_profile.city_id and buyer_profile.city_id != chef_profile.city_id:
            raise DRFValidationError(
                {'detail': 'You are in a different city. You can only order meals from users in your city.'}
            )

        if meal.pricing_mode == 'CREDIT':
            try:
                Wallet.adjust_balance(
                    user=self.request.user,
                    amount=-total,
                    transaction_type='SWAP_SPEND',
                    reference='ESCROW_PENDING'
                )
            except ValidationError as e:
                raise DRFValidationError({'credits': str(e.message)})

        order = serializer.save(buyer=self.request.user)

        if meal.pricing_mode == 'CREDIT':
            wallet = Wallet.objects.get(user=self.request.user)
            last_tx = wallet.transactions.order_by('-timestamp').first()
            if last_tx:
                last_tx.reference = f"ESCROW_ORDER_{order.id}"
                last_tx.save()

        meal.portions_available -= quantity
        meal.save()

        logger.info(
            f"Order #{order.id} placed by {self.request.user.username} "
            f"for {quantity}x {meal.title} ({meal.pricing_mode} mode)"
        )


class OrderDetailView(generics.RetrieveAPIView):
    """
    GET /api/orders/<id>/ -> Retrieve a single order.
    """
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Order.objects.filter(Q(buyer=user) | Q(meal__chef=user)).select_related('buyer', 'meal', 'meal__chef')


class OrderStatusUpdateView(APIView):
    """
    PATCH /api/orders/<id>/status/
    Chef updates the order status (ACCEPTED, PREPARING, READY, COMPLETED, CANCELLED).
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            order = Order.objects.get(pk=pk)
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        if order.meal.chef != request.user:
            return Response({'error': 'Only the chef can update order status.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = OrderStatusSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        new_status = serializer.validated_data['status']
        try:
            order.update_status(new_status)
        except ValidationError as e:
            return Response({'error': str(e.message)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'message': f'Order #{pk} status updated to {new_status}.',
            'order': OrderSerializer(order).data,
        })


class OrderRatingView(APIView):
    """
    POST /api/orders/<id>/rate/
    Buyer submits a rating for a COMPLETED order.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            order = Order.objects.get(pk=pk, buyer=request.user)
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        if order.status != 'COMPLETED':
            return Response({'error': 'You can only rate completed orders.'}, status=status.HTTP_400_BAD_REQUEST)

        if hasattr(order, 'rating'):
            return Response({'error': 'This order has already been rated.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = RatingSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(order=order)
            logger.info(f"Rating submitted for Order #{pk} by {request.user.username}")
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SwapRequestListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/orders/swaps/ -> List swap requests (sent to me or by me).
    POST /api/orders/swaps/ -> Create a swap request for a SWAP-mode meal.
    """
    serializer_class = SwapRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = OrderPagination

    def get_queryset(self):
        user = self.request.user
        return SwapRequest.objects.filter(
            Q(requester=user) | Q(target_meal__chef=user)
        ).select_related('requester', 'target_meal', 'target_meal__chef', 'offered_meal').order_by('-created_at')

    def perform_create(self, serializer):
        target_meal = serializer.validated_data['target_meal']
        requester_profile = Profile.objects.get(user=self.request.user)
        recipient_profile = Profile.objects.get(user=target_meal.chef)

        if requester_profile.city_id and recipient_profile.city_id and requester_profile.city_id != recipient_profile.city_id:
            raise DRFValidationError(
                {'detail': 'You are in a different city. Food swaps are only available between users in the same city.'}
            )

        lat = serializer.validated_data.get('lat')
        lon = serializer.validated_data.get('lon')
        if lat is not None and lon is not None:
            requester_point = f"POINT({lon} {lat})"
        else:
            requester_point = requester_profile.location

        MAX_SWAP_KM = 1.5
        if requester_point and recipient_profile.location:
            dist = calculate_haversine(requester_point, recipient_profile.location)
            if dist > MAX_SWAP_KM:
                raise DRFValidationError(
                    {'detail': 'This food swap is more than 1.5 km away and is unavailable.'}
                )

        serializer.save(requester=self.request.user)


class SwapRequestActionView(APIView):
    """
    POST /api/orders/swaps/<id>/accept/ -> Chef accepts a swap request.
    POST /api/orders/swaps/<id>/decline/ -> Chef declines a swap request.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, action):
        try:
            swap = SwapRequest.objects.get(pk=pk)
        except SwapRequest.DoesNotExist:
            return Response({'error': 'Swap request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if swap.target_meal.chef != request.user and swap.requester != request.user:
            return Response({'error': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

        try:
            if action == 'accept':
                if swap.target_meal.chef != request.user:
                    return Response({'error': 'Only the chef can accept a swap request.'}, status=status.HTTP_403_FORBIDDEN)
                swap.accept()
            elif action == 'decline':
                swap.decline()
            elif action == 'cancel':
                if swap.requester != request.user:
                    return Response({'error': 'Only the requester can cancel.'}, status=status.HTTP_403_FORBIDDEN)
                swap.status = 'CANCELLED'
                swap.save()
            else:
                return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)
        except ValidationError as e:
            return Response({'error': str(e.message)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'message': f'Swap request {action}ed.',
            'swap': SwapRequestSerializer(swap).data
        })
