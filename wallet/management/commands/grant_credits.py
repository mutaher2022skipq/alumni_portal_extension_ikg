from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from wallet.models import Wallet


class Command(BaseCommand):
    help = 'Grant food credits (and/or cash) to a user for testing.\n\nUsage:\n  python manage.py grant_credits <username> <credits> [--cash <amount>]'

    def add_arguments(self, parser):
        parser.add_argument('username', type=str, help='Username of the recipient')
        parser.add_argument('credits', type=float, nargs='?', default=0, help='Food credits to grant')
        parser.add_argument('--cash', type=float, default=0, help='PKR cash balance to grant (optional)')

    def handle(self, *args, **options):
        User = get_user_model()
        username = options['username']
        credits = options['credits']
        cash = options['cash']

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            self.stderr.write(self.style.ERROR(f'User "{username}" not found.'))
            return

        wallet, created = Wallet.objects.get_or_create(user=user)

        if credits:
            Wallet.adjust_balance(
                user=user,
                amount=credits,
                transaction_type='BUY_CREDITS',
                reference='ADMIN_GRANT'
            )
            self.stdout.write(self.style.SUCCESS(f'Granted {credits} food credits to {username}.'))

        if cash:
            Wallet.adjust_balance(
                user=user,
                amount=cash,
                transaction_type='CASH_DEPOSIT',
                reference='ADMIN_GRANT',
                is_cash=True
            )
            self.stdout.write(self.style.SUCCESS(f'Granted Rs {cash} cash to {username}.'))

        if not credits and not cash:
            self.stdout.write(f'{username} wallet: {wallet.balance} credits, Rs {wallet.cash_balance}')
