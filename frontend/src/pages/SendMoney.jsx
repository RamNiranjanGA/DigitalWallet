import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWalletStore } from '../store/walletStore';
import { api } from '../utils/api';
import { Send, Search, User, AlertCircle, ArrowLeft, Loader2, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SendMoney() {
  const { sendMoney } = useWalletStore();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  
  const [amountStr, setAmountStr] = useState('');
  const [pinValue, setPinValue] = useState(''); // PIN security input state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Debounced search function
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    const delayDebounce = setTimeout(async () => {
      try {
        const response = await api(`/transfer/search?q=${searchQuery}`);
        setSearchResults(response.data);
      } catch (err) {
        console.error('Recipient search error:', err);
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const selectRecipient = (recipient) => {
    setSelectedRecipient(recipient);
    setSearchQuery('');
    setSearchResults([]);
    setError('');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedRecipient) {
      setError('Please select a recipient.');
      return;
    }

    const parsed = parseFloat(amountStr);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    if (!/^\d{4}$/.test(pinValue)) {
      setError('Transaction PIN must be exactly 4 numeric digits.');
      return;
    }

    const amountInCents = Math.round(parsed * 100);

    setLoading(true);
    try {
      // Pass recipient identifier, amount in cents, and 4-digit security PIN
      await sendMoney(selectedRecipient.username, amountInCents, pinValue);
      setLoading(false);
      navigate('/');
    } catch (err) {
      setLoading(false);
      setError(err.message || 'Transfer failed. Check details, PIN, and balance.');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Back link */}
      <div>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors font-semibold"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Dashboard
        </button>
      </div>

      <div className="glass-panel p-6 md:p-8 relative overflow-hidden">
        {/* Border Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-500 to-primary-600"></div>

        <div className="flex items-center gap-3 border-b border-dark-800/80 pb-4 mb-6">
          <div className="rounded-xl bg-primary-500/10 p-2.5 text-primary-400">
            <Send className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white font-sans">Send Money (P2P)</h1>
            <p className="text-xs text-slate-400">Transfer funds instantly to any user wallet</p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-400 mb-6">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Recipient Search / Selected display */}
        {!selectedRecipient ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Search Recipient
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                  {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter recipient's username or email..."
                  className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 pl-9 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200"
                />
              </div>
            </div>

            {/* Results Dropdown */}
            {searchResults.length > 0 && (
              <div className="rounded-xl border border-dark-800 bg-dark-900 overflow-hidden divide-y divide-dark-800 max-h-56 overflow-y-auto">
                {searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectRecipient(p)}
                    className="w-full flex items-center justify-between p-3 text-left hover:bg-dark-950 transition-colors"
                  >
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">{p.name}</h4>
                      <p className="text-[11px] text-slate-400">@{p.username} &bull; {p.email}</p>
                    </div>
                    {p.kyc_status === 'verified' && (
                      <span className="text-[9px] bg-accent-500/10 text-accent-400 rounded-md px-1.5 py-0.5 border border-accent-500/20 font-bold uppercase">
                        Verified
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {searchQuery.trim().length >= 2 && searchResults.length === 0 && !searching && (
              <div className="py-4 text-center text-xs text-slate-500">
                No users found. Try searching for another name or email.
              </div>
            )}
          </div>
        ) : (
          /* Selected Recipient Card & Amount Form */
          <form onSubmit={handleSend} className="space-y-6">
            <div className="rounded-2xl border border-dark-800 bg-dark-900/40 p-4 relative">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-primary-500/10 p-2.5 text-primary-400">
                  <User className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-200 truncate">{selectedRecipient.name}</h4>
                  <p className="text-xs text-slate-400 truncate">@{selectedRecipient.username} &bull; {selectedRecipient.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecipient(null)}
                  className="text-xs text-primary-400 hover:text-primary-300 font-semibold transition-colors"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Amount input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Amount (USD)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-lg font-bold text-slate-400">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.10"
                  max="500.00"
                  required
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(e.target.value);
                    setError('');
                  }}
                  placeholder="0.00"
                  className="block w-full rounded-2xl border border-dark-800 bg-dark-950/60 py-4 pl-8 pr-4 text-2xl font-bold text-slate-100 placeholder-slate-650 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200"
                  disabled={loading}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500">
                Limits: Min $0.10 &bull; Max $500.00 per transaction
              </p>
            </div>

            {/* Security PIN code input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Confirm Transaction PIN
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={pinValue}
                  onChange={(e) => {
                    setPinValue(e.target.value.replace(/\D/g, ''));
                    setError('');
                  }}
                  placeholder="••••"
                  className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 pl-10 pr-4 text-center text-lg font-bold tracking-[0.5em] text-slate-200 placeholder-slate-600 focus:border-primary-500 focus:outline-none"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Submit Transfer */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full justify-center items-center gap-2 rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 py-4 px-4 text-sm font-bold text-white hover:from-primary-500 hover:to-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Executing Secure P2P Transfer...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Funds Now
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
