from rest_framework import serializers
from wallet.models import Wallet, CreditTransaction


class CreditTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditTransaction
        fields = ['id', 'amount', 'transaction_type', 'reference', 'timestamp']


class WalletSerializer(serializers.ModelSerializer):
    transactions = serializers.SerializerMethodField()

    class Meta:
        model = Wallet
        fields = ['id', 'balance', 'cash_balance', 'transactions']

    def get_transactions(self, obj):
        txs = obj.transactions.all().order_by('-timestamp')[:100]
        return CreditTransactionSerializer(txs, many=True).data


class BuyCreditsSerializer(serializers.Serializer):
    amount_pkr = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=150)
    reference = serializers.CharField(required=False, max_length=100)


class CashOutCreditsSerializer(serializers.Serializer):
    credits = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=1)


class DepositCashSerializer(serializers.Serializer):
    amount_pkr = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=100)
    reference = serializers.CharField(required=False, max_length=100)


class WithdrawCashSerializer(serializers.Serializer):
    amount_pkr = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=100)