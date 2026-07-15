from django.contrib import admin
from .models import Wallet, CreditTransaction


@admin.register(Wallet)
class WalletAdmin(admin.ModelAdmin):
    list_display = ('user', 'balance', 'cash_balance')
    list_select_related = ('user',)
    search_fields = ('user__username',)
    readonly_fields = ('balance', 'cash_balance')

    def has_add_permission(self, request):
        return False


@admin.register(CreditTransaction)
class CreditTransactionAdmin(admin.ModelAdmin):
    list_display = ('wallet', 'amount', 'transaction_type', 'reference', 'timestamp')
    list_filter = ('transaction_type',)
    search_fields = ('wallet__user__username', 'reference')
