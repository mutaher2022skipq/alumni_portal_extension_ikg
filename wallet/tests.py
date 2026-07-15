from django.test import TestCase
from django.core.exceptions import ValidationError
from django.contrib.auth import get_user_model
from wallet.models import Wallet, CreditTransaction

User = get_user_model()

class WalletLedgerTestCase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='buyer_navid',
            phone_number='+923007654321',
            password='password123'
        )

    def test_wallet_creation_on_adjustment(self):
        # Adjust balance should automatically create the wallet if it doesn't exist
        wallet, transaction = Wallet.adjust_balance(
            user=self.user,
            amount=10.00,
            transaction_type='BUY_CREDITS',
            reference='EP_12345'
        )
        
        self.assertEqual(wallet.balance, 10.00)
        self.assertEqual(transaction.amount, 10.00)
        self.assertEqual(transaction.transaction_type, 'BUY_CREDITS')
        self.assertEqual(transaction.reference, 'EP_12345')

    def test_insufficient_credits(self):
        # Initial wallet setup
        Wallet.adjust_balance(
            user=self.user,
            amount=5.00,
            transaction_type='BUY_CREDITS'
        )

        # Attempt to withdraw more than balance (e.g. spend 10.00)
        with self.assertRaises(ValidationError) as context:
            Wallet.adjust_balance(
                user=self.user,
                amount=-10.00,
                transaction_type='SWAP_SPEND'
            )
            
        self.assertIn("Insufficient food credits", str(context.exception))
        
        # Verify balance remains unchanged
        wallet = Wallet.objects.get(user=self.user)
        self.assertEqual(wallet.balance, 5.00)

    def test_multiple_adjustments(self):
        # Deposit
        Wallet.adjust_balance(self.user, 15.00, 'BUY_CREDITS')
        # Spend
        Wallet.adjust_balance(self.user, -3.00, 'SWAP_SPEND')
        # Earn
        Wallet.adjust_balance(self.user, 2.00, 'SWAP_EARN')

        wallet = Wallet.objects.get(user=self.user)
        self.assertEqual(wallet.balance, 14.00)
        
        # Check transaction history count
        self.assertEqual(wallet.transactions.count(), 3)
