import { useEffect, useState } from 'react'
import useWalletStore from '../stores/walletStore'
import { useToast } from '../components/Toast'
import LoadingSpinner from '../components/LoadingSpinner'
import TextField from '../components/TextField'

const TXN_LABELS = {
  SWAP_EARN: { label: 'Swap Earn', color: 'text-primary-green', bg: 'bg-primary-green/10' },
  SWAP_SPEND: { label: 'Swap Spend', color: 'text-red-500', bg: 'bg-red-50' },
  BUY_CREDITS: { label: 'Buy Credits', color: 'text-blue-600', bg: 'bg-blue-50' },
  CASH_OUT: { label: 'Cash Out', color: 'text-terracotta', bg: 'bg-terracotta/10' },
  REFUND: { label: 'Refund', color: 'text-primary-green', bg: 'bg-primary-green/10' },
  CASH_EARN: { label: 'Cash Earned', color: 'text-green-700', bg: 'bg-green-50' },
  CASH_DEPOSIT: { label: 'Cash Deposit', color: 'text-blue-600', bg: 'bg-blue-50' },
  CASH_WITHDRAWAL: { label: 'Cash Withdrawn', color: 'text-terracotta', bg: 'bg-terracotta/10' },
}

export default function WalletPage() {
  const { balance, cashBalance, transactions, fetchWallet, buyCredits, cashOut, depositCash, withdrawCash, loading, error } = useWalletStore()
  const toast = useToast()
  const [mode, setMode] = useState(null)
  const [amount, setAmount] = useState('')
  const [reference, setReference] = useState('')

  useEffect(() => { fetchWallet() }, [])

  const handleBuy = async (e) => {
    e.preventDefault()
    const success = await buyCredits(Number(amount), reference || `EP-${Date.now()}`)
    if (success) { setMode(null); setAmount(''); setReference(''); toast.success('Credits purchased successfully!') }
    else toast.error('Failed to purchase credits.')
  }

  const handleCashOut = async (e) => {
    e.preventDefault()
    const success = await cashOut(Number(amount))
    if (success) { setMode(null); setAmount(''); toast.success('Credits cashed out successfully!') }
    else toast.error('Failed to cash out credits.')
  }

  const handleDepositCash = async (e) => {
    e.preventDefault()
    const success = await depositCash(Number(amount), reference || `EP-${Date.now()}`)
    if (success) { setMode(null); setAmount(''); setReference(''); toast.success('Cash deposited successfully!') }
    else toast.error('Failed to deposit cash.')
  }

  const handleWithdrawCash = async (e) => {
    e.preventDefault()
    const success = await withdrawCash(Number(amount))
    if (success) { setMode(null); setAmount(''); toast.success('Cash withdrawn successfully!') }
    else toast.error('Failed to withdraw cash.')
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Finance</p>
        <h1 className="text-2xl font-bold text-primary-green">Wallet</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="bg-gradient-to-br from-primary-green via-primary-green to-primary-green-dark rounded-2xl p-6 text-white shadow-xl shadow-primary-green/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <p className="text-primary-green/50 text-sm font-medium">Food Credits Balance</p>
              <svg className="w-8 h-8 text-primary-green/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <p className="text-4xl font-extrabold mt-2 tracking-tight">{balance.toFixed(2)}</p>
            <p className="text-primary-green/50 text-xs mt-1">1 credit = Rs 150 PKR</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800 rounded-2xl p-6 text-white shadow-xl shadow-amber-200/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <p className="text-amber-50/50 text-sm font-medium">PKR Cash Balance</p>
              <svg className="w-8 h-8 text-amber-300/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-4xl font-extrabold mt-2 tracking-tight">Rs {cashBalance.toFixed(2)}</p>
            <p className="text-amber-50/50 text-xs mt-1">Withdrawable to bank</p>
          </div>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => setMode(mode === 'buy' ? null : 'buy')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
            mode === 'buy' ? 'bg-primary-green text-white shadow-lg shadow-primary-green/20' : 'bg-white text-primary-green border border-primary-green/30 hover:bg-primary-green/5'
          }`}
        >
          Buy Credits
        </button>
        <button
          onClick={() => setMode(mode === 'cashout' ? null : 'cashout')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
            mode === 'cashout' ? 'bg-terracotta text-white shadow-lg shadow-terracotta/20' : 'bg-white text-terracotta border border-terracotta/30 hover:bg-terracotta/5'
          }`}
        >
          Cash Out Credits
        </button>
        <button
          onClick={() => setMode(mode === 'deposit' ? null : 'deposit')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
            mode === 'deposit' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200/20' : 'bg-white text-blue-600 border border-blue-600/30 hover:bg-blue-50'
          }`}
        >
          Add Cash
        </button>
        <button
          onClick={() => setMode(mode === 'withdraw' ? null : 'withdraw')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
            mode === 'withdraw' ? 'bg-terracotta text-white shadow-lg shadow-terracotta/20' : 'bg-white text-terracotta border border-terracotta/30 hover:bg-terracotta/5'
          }`}
        >
          Withdraw
        </button>
      </div>

      {mode === 'buy' && (
        <form onSubmit={handleBuy} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4 animate-slide-up">
          <h3 className="font-bold text-gray-900 flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            Buy Food Credits
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Amount (PKR)</label>
            <TextField
              type="number" min="150" step="150" value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required placeholder="1500"
              prefix={<span className="text-gray-400 font-medium text-sm">Rs</span>}
            />
            {amount && (
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1.5">
                <svg className="w-4 h-4 text-primary-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                You will receive <span className="font-semibold text-primary-green">{(Number(amount) / 150).toFixed(2)}</span> credits
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Payment Reference <span className="font-normal text-gray-400">(optional)</span></label>
            <input value={reference} onChange={(e) => setReference(e.target.value)}
              placeholder="EasyPaisa/JazzCash receipt ID" className="input" />
          </div>
          {error && (
            <p className="text-sm text-red-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          )}
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition-all shadow-lg shadow-blue-200/50 active:scale-[0.98] flex items-center justify-center gap-2">
            {loading ? (
              <> <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing... </>
            ) : 'Purchase Credits'}
          </button>
        </form>
      )}

      {mode === 'cashout' && (
        <form onSubmit={handleCashOut} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4 animate-slide-up">
          <h3 className="font-bold text-gray-900 flex items-center gap-2.5">
            <div className="w-8 h-8 bg-terracotta/10 rounded-xl flex items-center justify-center">
              <svg className="w-4 h-4 text-terracotta" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            Cash Out Credits
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Credits to cash out</label>
            <input type="number" min="1" max={balance} step="0.01" value={amount}
              onChange={(e) => setAmount(e.target.value)} required className="input" />
            {amount && (
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1.5">
                <svg className="w-4 h-4 text-terracotta" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                You will receive <span className="font-semibold text-terracotta">Rs {(Number(amount) * 150).toFixed(0)}</span> PKR
              </p>
            )}
          </div>
          {error && (
            <p className="text-sm text-red-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          )}
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-terracotta to-orange-600 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all shadow-lg shadow-terracotta/20 active:scale-[0.98] flex items-center justify-center gap-2">
            {loading ? (
              <> <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing... </>
            ) : 'Cash Out'}
          </button>
        </form>
      )}

      {mode === 'deposit' && (
        <form onSubmit={handleDepositCash} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4 animate-slide-up">
          <h3 className="font-bold text-gray-900 flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            Add Cash (EasyPaisa/JazzCash)
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Amount (PKR)</label>
            <TextField
              type="number" min="100" step="100" value={amount}
              onChange={(e) => setAmount(e.target.value)} required placeholder="1000"
              prefix={<span className="text-gray-400 font-medium text-sm">Rs</span>}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Payment Reference <span className="font-normal text-gray-400">(optional)</span></label>
            <input value={reference} onChange={(e) => setReference(e.target.value)}
              placeholder="EasyPaisa/JazzCash receipt ID" className="input" />
          </div>
          {error && (
            <p className="text-sm text-red-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          )}
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition-all shadow-lg shadow-blue-200/50 active:scale-[0.98] flex items-center justify-center gap-2">
            {loading ? (
              <> <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing... </>
            ) : 'Add Cash'}
          </button>
        </form>
      )}

      {mode === 'withdraw' && (
        <form onSubmit={handleWithdrawCash} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4 animate-slide-up">
          <h3 className="font-bold text-gray-900 flex items-center gap-2.5">
            <div className="w-8 h-8 bg-terracotta/10 rounded-xl flex items-center justify-center">
              <svg className="w-4 h-4 text-terracotta" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            Withdraw to Bank Account
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Amount (PKR)</label>
            <input type="number" min="100" max={cashBalance} step="100" value={amount}
              onChange={(e) => setAmount(e.target.value)} required className="input" />
            {cashBalance === 0 && <p className="text-xs text-red-500 mt-1">No cash balance available</p>}
          </div>
          {error && (
            <p className="text-sm text-red-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          )}
          <button type="submit" disabled={loading || cashBalance === 0}
            className="w-full py-3 bg-gradient-to-r from-terracotta to-orange-600 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all shadow-lg shadow-terracotta/20 active:scale-[0.98] flex items-center justify-center gap-2">
            {loading ? (
              <> <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing... </>
            ) : 'Withdraw to Bank'}
          </button>
        </form>
      )}

      <div>
        <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Transaction History
        </h2>
        {transactions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-16 h-16 mx-auto mb-3 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-sm text-gray-400">No transactions yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {transactions.map((txn) => {
              const tcfg = TXN_LABELS[txn.transaction_type] || { label: txn.transaction_type, color: 'text-gray-700', bg: 'bg-gray-50' }
              return (
                <div key={txn.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3.5 flex justify-between items-center shadow-sm transition-all hover:shadow-md hover:border-gray-200 animate-fade-up">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tcfg.bg} shrink-0`}>
                      {['SWAP_EARN', 'REFUND', 'CASH_EARN', 'CASH_DEPOSIT'].includes(txn.transaction_type) ? (
                        <svg className={`w-5 h-5 ${tcfg.color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                        </svg>
                      ) : (
                        <svg className={`w-5 h-5 ${tcfg.color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className={`text-sm font-semibold ${tcfg.color}`}>{tcfg.label}</p>
                      {txn.reference && <p className="text-xs text-gray-400 mt-0.5 truncate">{txn.reference}</p>}
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className={`text-sm font-bold ${txn.amount >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {txn.amount >= 0 ? '+' : ''}{Number(txn.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(txn.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}