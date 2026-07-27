import { create } from 'zustand';
import { api } from '../utils/api';
import { supabase } from '../config/supabase';
import { useAuthStore } from './authStore';
import toast from 'react-hot-toast';

export const useWalletStore = create((set, get) => {
  let walletSubscription = null;
  let transactionSubscription = null;

  return {
    wallet: null,
    transactions: [],
    pagination: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    },
    loadingWallet: false,
    loadingTransactions: false,
    error: null,

    fetchWallet: async () => {
      set({ loadingWallet: true, error: null });
      try {
        const response = await api('/wallet/balance');
        set({ wallet: response.data, loadingWallet: false });
        return response.data;
      } catch (err) {
        set({ error: err.message, loadingWallet: false });
        throw err;
      }
    },

    topup: async (amount) => {
      set({ loadingWallet: true, error: null });
      try {
        const response = await api('/wallet/topup', {
          body: { amount },
        });
        
        // Update balance in local state immediately
        const { transaction } = response.data;
        
        toast.success(`Simulated top-up of $${(amount / 100).toFixed(2)} initiated!`);
        
        // Refresh balance and transactions
        await get().fetchWallet();
        get().fetchTransactions(1);
        
        return response.data;
      } catch (err) {
        set({ error: err.message, loadingWallet: false });
        toast.error(err.message || 'Top-up failed');
        throw err;
      }
    },

    sendMoney: async (recipient, amount, pin) => {
      set({ loadingWallet: true, error: null });
      try {
        const response = await api('/transfer/send', {
          body: { recipient, amount, pin },
        });

        toast.success(`Transferred $${(amount / 100).toFixed(2)} successfully!`);
        
        // Refresh balance and transactions
        await get().fetchWallet();
        get().fetchTransactions(1);

        return response.data;
      } catch (err) {
        set({ error: err.message, loadingWallet: false });
        toast.error(err.message || 'Transfer failed');
        throw err;
      }
    },

    fetchTransactions: async (page = 1, filters = {}) => {
      set({ loadingTransactions: true });
      try {
        const queryParams = new URLSearchParams({
          page,
          limit: get().pagination.limit,
          ...filters,
        }).toString();

        const response = await api(`/transactions?${queryParams}`);
        const { transactions, pagination } = response.data;
        
        set({
          transactions,
          pagination,
          loadingTransactions: false,
        });
        return response.data;
      } catch (err) {
        set({ error: err.message, loadingTransactions: false });
        throw err;
      }
    },

    subscribeToUpdates: () => {
      const user = useAuthStore.getState().user;
      const currentWallet = get().wallet;
      
      if (!user || !currentWallet) return;

      // Prevent duplicate subscriptions
      get().unsubscribeFromUpdates();

      const walletId = currentWallet.id;
      const userId = user.id;

      // 1. Subscribe to updates on wallets (realtime balance changes)
      walletSubscription = supabase
        .channel(`wallet-updates-${walletId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'wallets',
            filter: `id=eq.${walletId}`,
          },
          (payload) => {
            const oldBalance = get().wallet?.balance || 0;
            const newBalance = payload.new.balance;
            
            // Set updated wallet
            set((state) => ({
              wallet: state.wallet ? { ...state.wallet, balance: newBalance } : null,
            }));

            // Alert user of incoming credit changes that did not originate from active client P2P/Topup response
            if (newBalance > oldBalance) {
              const diff = newBalance - oldBalance;
              // We check if this was likely an incoming transfer by checking new transactions
              get().fetchTransactions(1);
            }
          }
        )
        .subscribe();

      // 2. Subscribe to transactions table changes
      transactionSubscription = supabase
        .channel(`transaction-updates-${walletId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'transactions',
          },
          (payload) => {
            const tx = payload.new;
            const isRelated = tx.sender_wallet_id === walletId || tx.receiver_wallet_id === walletId;
            
            if (isRelated) {
              get().fetchTransactions(1);
              
              // If we are the receiver of a transfer, trigger an in-app notification
              if (tx.receiver_wallet_id === walletId && tx.type === 'transfer') {
                const amtFormatted = (tx.amount / 100).toFixed(2);
                toast.success(`You received a credit of $${amtFormatted}!`, {
                  icon: '💰',
                  duration: 5000,
                });
                get().fetchWallet(); // force refresh balance
              }
            }
          }
        )
        .subscribe();
    },

    unsubscribeFromUpdates: () => {
      if (walletSubscription) {
        supabase.removeChannel(walletSubscription).catch(() => {});
        walletSubscription = null;
      }
      if (transactionSubscription) {
        supabase.removeChannel(transactionSubscription).catch(() => {});
        transactionSubscription = null;
      }
    },
  };
});
