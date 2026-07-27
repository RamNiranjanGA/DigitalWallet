import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWalletStore } from '../store/walletStore';
import { ArrowUpCircle, ShieldCheck, CreditCard, AlertCircle, ArrowLeft, Loader2, Info } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TopUp() {
  const { topup } = useWalletStore();
  const navigate = useNavigate();

  const [amountStr, setAmountStr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const presets = [10, 20, 50, 100]; // Preset amounts in USD

  const handlePresetClick = (val) => {
    setAmountStr(val.toString());
    setError('');
  };

  const handleTopup = async (e) => {
    e.preventDefault();
    setError('');

    const parsed = parseFloat(amountStr);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    // Convert to cents (integer)
    const amountInCents = Math.round(parsed * 100);

    setLoading(true);
    try {
      await topup(amountInCents);
      setLoading(false);
      navigate('/');
    } catch (err) {
      setLoading(false);
      setError(err.message || 'Payment processing failed. Try again.');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Back to Dashboard */}
      <div>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors font-semibold"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Dashboard
        </button>
      </div>

      {/* Main Container */}
      <div className="glass-panel p-6 md:p-8 relative overflow-hidden">
        {/* Decorative Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-accent-500"></div>

        <div className="flex items-center gap-3 border-b border-dark-800/80 pb-4 mb-6">
          <div className="rounded-xl bg-accent-500/10 p-2.5 text-accent-400">
            <ArrowUpCircle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Add Money to Wallet</h1>
            <p className="text-xs text-slate-400">Top up your balance instantly via simulated gateway</p>
          </div>
        </div>

        {/* Local Error Message */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-400 mb-6">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleTopup} className="space-y-6">
          {/* Amount Inputs */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Enter Amount (USD)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-lg font-bold text-slate-400">
                $
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError('');
                }}
                placeholder="0.00"
                className="block w-full rounded-2xl border border-dark-800 bg-dark-950/60 py-4 pl-8 pr-4 text-2xl font-bold text-slate-100 placeholder-slate-600 focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 transition duration-200"
                disabled={loading}
              />
            </div>
          </div>

          {/* Quick presets */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Popular Presets
            </label>
            <div className="grid grid-cols-4 gap-2">
              {presets.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handlePresetClick(val)}
                  disabled={loading}
                  className="rounded-xl border border-dark-800 bg-dark-900/40 py-2.5 text-sm font-bold text-slate-300 hover:bg-dark-800 hover:border-slate-500 hover:text-white transition-all duration-200"
                >
                  +${val}
                </button>
              ))}
            </div>
          </div>

          {/* Simulated Gateway Info */}
          <div className="rounded-xl border border-dark-800/80 bg-dark-900/20 p-4 text-xs text-slate-400 space-y-2">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-primary-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-300">Developer Testing Tips:</p>
                <p className="mt-0.5 leading-relaxed">
                  This simulates a credit card payment gateway. Transactions succeed with a 95% rate.
                </p>
                <p className="mt-1 leading-relaxed">
                  To test a <span className="text-red-400 font-semibold">Failed status transaction</span>, enter exactly <span className="font-semibold text-slate-200">$420.00</span>.
                </p>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full justify-center items-center gap-2 rounded-2xl bg-gradient-to-r from-accent-600 to-accent-500 py-4 px-4 text-sm font-bold text-white hover:from-accent-500 hover:to-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Contacting Gateway Simulator...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Confirm Simulated Payment
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="flex justify-center items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="h-4 w-4 text-accent-600" />
        Secured mock environment. No real funds are transferred.
      </div>
    </div>
  );
}
