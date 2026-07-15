from django.db import models, transaction
from django.conf import settings
from django.core.exceptions import ValidationError
from decimal import Decimal


class Wallet(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='wallet'
    )
    # Food Credits balance (virtual currency)
    balance = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text="Available balance in Food Credits"
    )
    # PKR Cash balance (real money)
    cash_balance = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text="Available balance in PKR"
    )

    def __str__(self):
        return f"{self.user.username}'s Wallet ({self.balance} Credits, Rs {self.cash_balance})"

    @classmethod
    def adjust_balance(cls, user, amount, transaction_type, reference=None, is_cash=False):
        """
        Adjusts the wallet balance for a user within a transaction block.
        Prevents concurrency issues using select_for_update.
        is_cash: True for PKR cash balance, False for food credits
        """
        amount_dec = Decimal(str(amount))
        with transaction.atomic():
            wallet, created = cls.objects.select_for_update().get_or_create(
                user=user,
                defaults={'balance': Decimal('0.00'), 'cash_balance': Decimal('0.00')}
            )

            if is_cash:
                new_balance = wallet.cash_balance + amount_dec
                if new_balance < 0:
                    raise ValidationError(
                        f"Insufficient cash balance. Required: {-amount_dec}, Available: {wallet.cash_balance}"
                    )
                wallet.cash_balance = new_balance
            else:
                new_balance = wallet.balance + amount_dec
                if new_balance < 0:
                    raise ValidationError(
                        f"Insufficient food credits. Required: {-amount_dec}, Available: {wallet.balance}"
                    )
                wallet.balance = new_balance

            wallet.save()

            # Record the transaction entry
            ledger_entry = CreditTransaction.objects.create(
                wallet=wallet,
                amount=amount_dec,
                transaction_type=transaction_type,
                reference=reference
            )

            return wallet, ledger_entry


class CreditTransaction(models.Model):
    TRANSACTION_TYPE_CHOICES = [
        ('SWAP_EARN', 'Earned from Swapping Food'),
        ('SWAP_SPEND', 'Spent to Claim Food'),
        ('BUY_CREDITS', 'Purchased Credits (EasyPaisa/JazzCash)'),
        ('CASH_OUT', 'Cashed Out Credits'),
        ('REFUND', 'Refund for Cancelled Order'),
        ('CASH_EARN', 'Earned from Cash Order'),
        ('CASH_DEPOSIT', 'Cash Deposited (EasyPaisa/JazzCash)'),
        ('CASH_WITHDRAWAL', 'Cash Withdrawn to Bank'),
    ]

    wallet = models.ForeignKey(
        Wallet,
        on_delete=models.CASCADE,
        related_name='transactions'
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Positive for deposits, negative for withdrawals"
    )
    transaction_type = models.CharField(
        max_length=20,
        choices=TRANSACTION_TYPE_CHOICES
    )
    reference = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Reference id representing order ID or payment receipt ID"
    )
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        sign = "+" if self.amount >= 0 else ""
        return f"{self.wallet.user.username}: {sign}{self.amount} ({self.get_transaction_type_display()})"
