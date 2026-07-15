from decimal import Decimal
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from wallet.models import Wallet
from wallet.serializers import (
    WalletSerializer, BuyCreditsSerializer, CashOutCreditsSerializer,
    DepositCashSerializer, WithdrawCashSerializer
)

# Conversion rate: 1 Food Credit = 150 PKR
CREDIT_PKR_RATE = Decimal('150.00')


class WalletView(generics.RetrieveAPIView):
    """
    GET /api/wallet/  -> Retrieve current user's wallet (credits + cash) and transaction history.
    """
    serializer_class = WalletSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        wallet, _ = Wallet.objects.get_or_create(user=self.request.user)
        return wallet


class BuyCreditsView(APIView):
    """
    POST /api/wallet/buy/
    Mock gateway to purchase Food Credits using PKR.
    Body:
        amount_pkr: float - Amount in PKR to convert into credits
        reference:  str   - Payment receipt ID (from EasyPaisa / JazzCash)
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = BuyCreditsSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        pkr_dec = serializer.validated_data['amount_pkr']
        reference = serializer.validated_data.get('reference', 'MOCK_GATEWAY')

        # Convert PKR amount to credits
        credits_earned = (pkr_dec / CREDIT_PKR_RATE).quantize(Decimal('0.01'))

        wallet, _ = Wallet.adjust_balance(
            user=request.user,
            amount=credits_earned,
            transaction_type='BUY_CREDITS',
            reference=reference,
            is_cash=False
        )

        return Response({
            'message': f'Successfully purchased {credits_earned} Food Credits.',
            'credits_purchased': str(credits_earned),
            'pkr_paid': str(pkr_dec),
            'new_credit_balance': str(wallet.balance),
            'new_cash_balance': str(wallet.cash_balance),
        }, status=status.HTTP_200_OK)


class CashOutCreditsView(APIView):
    """
    POST /api/wallet/cashout/
    Cash out earned Food Credits back to PKR (added to cash balance).
    Body:
        credits: float - Number of Food Credits to cash out
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CashOutCreditsSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        credits_dec = serializer.validated_data['credits']
        pkr_amount = (credits_dec * CREDIT_PKR_RATE).quantize(Decimal('0.01'))

        try:
            wallet, _ = Wallet.adjust_balance(
                user=request.user,
                amount=-credits_dec,
                transaction_type='CASH_OUT',
                reference='CASHOUT',
                is_cash=False
            )
            # Add equivalent PKR to cash balance
            wallet, _ = Wallet.adjust_balance(
                user=request.user,
                amount=pkr_amount,
                transaction_type='CASH_DEPOSIT',
                reference='CASHOUT_FROM_CREDITS',
                is_cash=True
            )
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'message': f'Successfully cashed out {credits_dec} credits for Rs {pkr_amount}.',
            'credits_deducted': str(credits_dec),
            'pkr_added_to_cash': str(pkr_amount),
            'new_credit_balance': str(wallet.balance),
            'new_cash_balance': str(wallet.cash_balance),
        }, status=status.HTTP_200_OK)


class DepositCashView(APIView):
    """
    POST /api/wallet/deposit/
    Deposit PKR to cash balance (mock EasyPaisa/JazzCash gateway).
    Body:
        amount_pkr: float - Amount in PKR
        reference:  str   - Payment receipt ID
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = DepositCashSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        pkr_dec = serializer.validated_data['amount_pkr']
        reference = serializer.validated_data.get('reference', 'MOCK_GATEWAY')

        wallet, _ = Wallet.adjust_balance(
            user=request.user,
            amount=pkr_dec,
            transaction_type='CASH_DEPOSIT',
            reference=reference,
            is_cash=True
        )

        return Response({
            'message': f'Successfully deposited Rs {pkr_dec} to cash balance.',
            'pkr_deposited': str(pkr_dec),
            'new_credit_balance': str(wallet.balance),
            'new_cash_balance': str(wallet.cash_balance),
        }, status=status.HTTP_200_OK)


class WithdrawCashView(APIView):
    """
    POST /api/wallet/withdraw/
    Withdraw PKR from cash balance (mock bank transfer).
    Body:
        amount_pkr: float - Amount in PKR to withdraw
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = WithdrawCashSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        pkr_dec = serializer.validated_data['amount_pkr']

        try:
            wallet, _ = Wallet.adjust_balance(
                user=request.user,
                amount=-pkr_dec,
                transaction_type='CASH_WITHDRAWAL',
                reference='BANK_TRANSFER',
                is_cash=True
            )
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'message': f'Successfully withdrew Rs {pkr_dec} to your bank account.',
            'pkr_withdrawn': str(pkr_dec),
            'new_credit_balance': str(wallet.balance),
            'new_cash_balance': str(wallet.cash_balance),
        }, status=status.HTTP_200_OK)