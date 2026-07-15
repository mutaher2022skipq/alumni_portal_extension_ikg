from django.urls import path
from wallet.views import (
    WalletView, BuyCreditsView, CashOutCreditsView,
    DepositCashView, WithdrawCashView
)

app_name = 'wallet'

urlpatterns = [
    path('', WalletView.as_view(), name='wallet'),
    path('buy/', BuyCreditsView.as_view(), name='buy-credits'),
    path('cashout/', CashOutCreditsView.as_view(), name='cashout-credits'),
    path('deposit/', DepositCashView.as_view(), name='deposit-cash'),
    path('withdraw/', WithdrawCashView.as_view(), name='withdraw-cash'),
]