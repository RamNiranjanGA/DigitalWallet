import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useWalletStore } from '../store/walletStore';
import Navbar from './Navbar';
import { Lock, ShieldAlert, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * Route protection and initialization layout.
 * Ensures the user has a valid session token, loads wallet details,
 * checks transaction PIN configurations, and manages realtime socket lifecycles.
 */
export default function Layout() {
  const { token, hasPin, loadProfile, setPin } = useAuthStore();
  const { fetchWallet, subscribeToUpdates, unsubscribeFromUpdates, wallet } = useWalletStore();

  // Create PIN setup states
  const [pinValue, setPinValue] = useState('');
  const [confirmPinValue, setConfirmPinValue] = useState('');
  const [pinError, setPinError] = useState('');
  const [settingPin, setSettingPin] = useState(false);

  useEffect(() => {
    if (token) {
      // 1. Initial wallet load
      fetchWallet()
        .then(() => {
          // 2. Once wallet is loaded, connect Supabase Realtime listener
          subscribeToUpdates();
        })
        .catch((err) => {
          console.error('Failed to load wallet on initialization:', err);
        });

      // 3. Check if user profile has configured their PIN
      loadProfile().catch((err) => {
        console.error('Failed to check PIN status on load:', err);
      });
    }

    // Cleanup: disconnect subscription when component unmounts
    return () => {
      unsubscribeFromUpdates();
    };
  }, [token, fetchWallet, subscribeToUpdates, unsubscribeFromUpdates, loadProfile]);

  // Sync realtime client again if wallet changes/re-loaded
  useEffect(() => {
    if (token && wallet) {
      subscribeToUpdates();
    }
  }, [wallet, token, subscribeToUpdates]);

  const handleCreatePin = async (e) => {
    e.preventDefault();
    setPinError('');

    if (!/^\d{4}$/.test(pinValue)) {
      setPinError('PIN must be exactly 4 digits.');
      return;
    }

    if (pinValue !== confirmPinValue) {
      setPinError('Passwords/PINs do not match.');
      return;
    }

    setSettingPin(true);
    try {
      await setPin(pinValue);
      toast.success('Transaction PIN configured successfully! Your wallet is now secure.', {
        icon: '🛡️',
        duration: 5000,
      });
    } catch (err) {
      setPinError(err.message || 'Failed to save transaction PIN.');
    } finally {
      setSettingPin(false);
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Enforce PIN setup before allowing access to dashboard
  if (!hasPin) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-950 px-4">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/4 h-64 w-64 rounded-full bg-primary-500/10 blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full bg-accent-500/5 blur-3xl"></div>

        <div className="w-full max-w-sm glass-panel p-8 relative overflow-hidden space-y-6">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-500 to-accent-500"></div>

          <div className="text-center space-y-2">
            <div className="inline-flex rounded-2xl bg-primary-600/15 p-3.5 text-primary-400 border border-primary-500/25">
              <Lock className="h-6 w-6 animate-pulse" />
            </div>
            <h2 className="text-xl font-bold text-white font-sans">Set Transaction PIN</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              To secure your wallet balance and authorize transfers, configure a secure 4-digit numeric PIN.
            </p>
          </div>

          {pinError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-xs text-red-400">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{pinError}</span>
            </div>
          )}

          <form onSubmit={handleCreatePin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Enter 4-Digit PIN
              </label>
              <input
                type="password"
                maxLength={4}
                required
                value={pinValue}
                onChange={(e) => {
                  setPinValue(e.target.value.replace(/\D/g, ''));
                  setPinError('');
                }}
                placeholder="••••"
                className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 px-4 text-center text-xl font-bold tracking-[0.5em] text-slate-100 placeholder-slate-600 focus:border-primary-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Confirm 4-Digit PIN
              </label>
              <input
                type="password"
                maxLength={4}
                required
                value={confirmPinValue}
                onChange={(e) => {
                  setConfirmPinValue(e.target.value.replace(/\D/g, ''));
                  setPinError('');
                }}
                placeholder="••••"
                className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 px-4 text-center text-xl font-bold tracking-[0.5em] text-slate-100 placeholder-slate-600 focus:border-primary-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={settingPin}
              className="flex w-full justify-center items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 py-3 text-xs font-bold text-white hover:from-primary-500 hover:to-primary-400 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
            >
              {settingPin ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm & Activate PIN'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
