import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWalletStore } from '../store/walletStore';
import { useAuthStore } from '../store/authStore';
import { ArrowUpRight, ArrowDownLeft, Send, ArrowUpCircle, History, Copy, Eye, EyeOff, Lock, Unlock, Loader2, AlertCircle, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { user, verifyPin } = useAuthStore();
  const { wallet, transactions, loadingWallet, fetchWallet, fetchTransactions } = useWalletStore();

  // Balance lock states
  const [isRevealed, setIsRevealed] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    fetchWallet().catch(() => {});
    fetchTransactions(1, { limit: 5 }).catch(() => {});
  }, [fetchWallet, fetchTransactions]);

  const copyWalletId = () => {
    if (wallet?.id) {
      navigator.clipboard.writeText(wallet.id);
      toast.success('Wallet ID copied to clipboard!');
    }
  };

  const formatBalance = (cents) => {
    return (cents / 100).toLocaleString('en-US', {
      style: 'currency',
      currency: wallet?.currency || 'USD',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return 'bg-accent-500/10 text-accent-400 border border-accent-500/20';
      case 'failed':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      default:
        return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
    }
  };

  const handleVerifyPin = async (e) => {
    e.preventDefault();
    setPinError('');

    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('PIN must be exactly 4 digits.');
      return;
    }

    setVerifying(true);
    try {
      const isOk = await verifyPin(pinInput);
      if (isOk) {
        setIsRevealed(true);
        setShowPinModal(false);
        setPinInput('');
        toast.success('Wallet balance revealed!');
      } else {
        setPinError('Incorrect PIN.');
      }
    } catch (err) {
      setPinError(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white font-sans">
            Hello, <span className="text-gradient-primary">{user?.metadata?.name || 'User'}</span>
          </h1>
          <p className="text-sm text-slate-400">
            Here's a summary of your digital account status.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-semibold bg-dark-900/50 rounded-lg p-2 border border-dark-800 self-start md:self-auto">
          Last updated: {wallet?.updated_at ? new Date(wallet.updated_at).toLocaleTimeString() : 'syncing...'}
        </div>
      </div>

      {/* Main Balance & Action Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Wallet Card */}
        <div className="md:col-span-2 relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-800 via-primary-950 to-dark-950 p-6 md:p-8 border border-primary-500/25 shadow-premium">
          {/* Decorative Glowing Orbs */}
          <div className="absolute -top-12 -right-12 h-44 w-44 rounded-full bg-primary-500/10 blur-3xl"></div>
          <div className="absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-accent-500/5 blur-3xl"></div>

          <div className="flex flex-col justify-between h-full space-y-8">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-primary-200/70">
                Apex Balance Card
              </span>
              <span className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-semibold text-white border border-white/10">
                {wallet?.currency || 'USD'}
              </span>
            </div>

            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-1">Available Balance</p>
                {loadingWallet ? (
                  <div className="h-12 w-48 animate-pulse rounded-lg bg-white/5"></div>
                ) : isRevealed ? (
                  <h3 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white font-sans transition-all duration-300">
                    {formatBalance(wallet?.balance || 0)}
                  </h3>
                ) : (
                  <h3 className="text-4xl md:text-5xl font-extrabold tracking-widest text-slate-400 font-sans tracking-[0.25em] transition-all duration-300 select-none">
                    ••••••
                  </h3>
                )}
              </div>

              {/* Reveal/Hide Button */}
              {!loadingWallet && (
                isRevealed ? (
                  <button
                    onClick={() => setIsRevealed(false)}
                    className="flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition-all"
                  >
                    <EyeOff className="h-4 w-4" /> Hide
                  </button>
                ) : (
                  <button
                    onClick={() => setShowPinModal(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-primary-600 border border-primary-500/30 px-3 py-2 text-xs font-bold text-white hover:bg-primary-500 shadow-lg shadow-primary-500/20 active:scale-[0.98] transition-all"
                  >
                    <Lock className="h-4 w-4" /> Reveal Balance
                  </button>
                )
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-white/5 pt-4 text-xs text-slate-400">
              <div className="flex items-center gap-1.5 overflow-hidden">
                <span className="shrink-0 font-semibold">Wallet ID:</span>
                <span className="truncate font-mono">{wallet?.id || '---------'}</span>
                {wallet?.id && (
                  <button
                    onClick={copyWalletId}
                    className="rounded p-1 hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
                    title="Copy ID"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                )}
              </div>
              <span className="shrink-0 rounded-full bg-accent-500/10 px-2 py-0.5 text-[10px] font-bold text-accent-400 border border-accent-500/20">
                Active Client
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="glass-panel p-6 flex flex-col justify-between space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Quick Actions
          </h3>
          
          <div className="grid grid-cols-2 gap-4 flex-1 pt-2">
            <Link
              to="/send"
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dark-800 bg-dark-900/40 p-4 text-center hover:bg-primary-600/15 hover:border-primary-500/30 hover:text-primary-400 transition-all duration-300 group"
            >
              <span className="rounded-xl bg-primary-600/10 p-3 group-hover:bg-primary-600/20 transition-colors">
                <Send className="h-5 w-5 text-primary-400" />
              </span>
              <span className="text-sm font-semibold">Send P2P</span>
            </Link>

            <Link
              to="/topup"
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dark-800 bg-dark-900/40 p-4 text-center hover:bg-accent-600/15 hover:border-accent-500/30 hover:text-accent-400 transition-all duration-300 group"
            >
              <span className="rounded-xl bg-accent-600/10 p-3 group-hover:bg-accent-600/20 transition-colors">
                <ArrowUpCircle className="h-5 w-5 text-accent-400" />
              </span>
              <span className="text-sm font-semibold">Top Up</span>
            </Link>
          </div>

          <Link
            to="/transactions"
            className="flex items-center justify-center gap-2 rounded-xl bg-dark-900 border border-dark-800 py-3 text-xs font-bold text-slate-300 hover:bg-dark-800 hover:text-white transition-colors"
          >
            <History className="h-4 w-4" />
            View Transaction History
          </Link>
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="glass-panel p-6">
        <div className="flex items-center justify-between border-b border-dark-800/80 pb-4 mb-4">
          <h3 className="text-lg font-bold text-white">Recent Transactions</h3>
          <Link
            to="/transactions"
            className="text-xs font-semibold text-primary-400 hover:text-primary-300 transition-colors"
          >
            See All
          </Link>
        </div>

        {transactions.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-sm">
            No transactions found. Make a top-up or send money to get started!
          </div>
        ) : (
          <div className="divide-y divide-dark-800/50">
            {transactions.slice(0, 5).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-3.5 hover:bg-dark-900/25 px-2 rounded-xl transition-all duration-150"
              >
                {/* Transaction Icon / Direction Details */}
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-full p-2.5 ${
                      tx.direction === 'credit'
                        ? 'bg-accent-500/10 text-accent-400'
                        : 'bg-primary-500/10 text-primary-400'
                    }`}
                  >
                    {tx.direction === 'credit' ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">
                      {tx.type === 'topup' ? 'Top Up' : `To: ${tx.counterparty?.name || tx.counterparty?.username}`}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {new Date(tx.createdAt).toLocaleDateString()} &bull; {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                {/* Amount / Status */}
                <div className="text-right">
                  <span
                    className={`text-sm font-bold block ${
                      tx.direction === 'credit' ? 'text-accent-400' : 'text-slate-200'
                    }`}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}${((tx.amount) / 100).toFixed(2)}
                  </span>
                  <span className={`inline-block text-[9px] font-bold uppercase rounded-md px-1.5 py-0.5 mt-1 ${getStatusColor(tx.status)}`}>
                    {tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reveal Balance PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl border border-dark-800 bg-dark-950 p-6 shadow-premium">
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary-500"></div>
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-dark-800 pb-3 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary-400" /> Verify Security PIN
              </h3>
              <button
                onClick={() => { setShowPinModal(false); setPinInput(''); setPinError(''); }}
                className="rounded-lg p-1 hover:bg-dark-900 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pinError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-xs text-red-400 mb-4">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{pinError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyPin} className="space-y-4">
              <div>
                <p className="text-xs text-slate-400 leading-relaxed mb-3">
                  Please enter your 4-digit security PIN to reveal your available wallet balance.
                </p>
                <input
                  type="password"
                  maxLength={4}
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, ''));
                    setPinError('');
                  }}
                  placeholder="••••"
                  className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 px-4 text-center text-xl font-bold tracking-[0.5em] text-slate-100 focus:border-primary-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={verifying}
                className="flex w-full justify-center items-center gap-1.5 rounded-xl bg-primary-600 py-2.5 text-xs font-bold text-white hover:bg-primary-500 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unlock className="h-4 w-4" />}
                Verify & Reveal Balance
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
