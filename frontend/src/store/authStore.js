import { create } from 'zustand';
import { api } from '../utils/api';
import { supabase } from '../config/supabase';

// Pre-initialize Supabase session if token exists in sessionStorage (cleared on tab close)
const initialToken = sessionStorage.getItem('wallet_token');
const initialUser = sessionStorage.getItem('wallet_user') 
  ? JSON.parse(sessionStorage.getItem('wallet_user')) 
  : null;

if (initialToken) {
  supabase.auth.setSession({
    access_token: initialToken,
    refresh_token: '',
  }).catch((err) => console.error('Supabase session load error:', err));
}

export const useAuthStore = create((set, get) => ({
  user: initialUser,
  token: initialToken,
  hasPin: false, // Tracks if user has set up a transaction PIN
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api('/auth/login', {
        body: { email, password },
      });
      
      const { token, user } = response.data;
      
      // Save in sessionStorage (cleared on window/tab close)
      sessionStorage.setItem('wallet_token', token);
      sessionStorage.setItem('wallet_user', JSON.stringify(user));
      
      // Sync with Supabase client (for Realtime listeners)
      await supabase.auth.setSession({
        access_token: token,
        refresh_token: '',
      });

      set({ token, user, loading: false });
      
      // Load PIN status
      await get().loadProfile();

      return response;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  signup: async (email, password, name, phone, username) => {
    set({ loading: true, error: null });
    try {
      const response = await api('/auth/signup', {
        body: { email, password, name, phone, username },
      });
      set({ loading: false });
      return response;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  loadProfile: async () => {
    try {
      const response = await api('/profile');
      set({ hasPin: response.data.hasPin });
      return response.data;
    } catch (err) {
      console.error('Failed to load profile details in store:', err);
    }
  },

  setPin: async (pin) => {
    set({ loading: true, error: null });
    try {
      const response = await api('/profile/set-pin', {
        body: { pin },
      });
      set({ hasPin: true, loading: false });
      return response;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  verifyPin: async (pin) => {
    try {
      const response = await api('/profile/verify-pin', {
        body: { pin },
      });
      return response.success;
    } catch (err) {
      throw err;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
    } finally {
      sessionStorage.removeItem('wallet_token');
      sessionStorage.removeItem('wallet_user');
      await supabase.auth.signOut().catch(() => {});
      set({ token: null, user: null, hasPin: false, loading: false, error: null });
    }
  },

  resetPasswordRequest: async (email) => {
    set({ loading: true, error: null });
    try {
      const response = await api('/auth/reset-password-request', {
        body: { email },
      });
      set({ loading: false });
      return response;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  updatePassword: async (password) => {
    set({ loading: true, error: null });
    try {
      const response = await api('/auth/update-password', {
        body: { password },
      });
      set({ loading: false });
      return response;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  updateLocalUserMetadata: (name, phone) => {
    const currentUser = useAuthStore.getState().user;
    if (currentUser) {
      const updatedUser = {
        ...currentUser,
        metadata: {
          ...currentUser.metadata,
          name: name ?? currentUser.metadata.name,
        },
        phone: phone ?? currentUser.phone,
      };
      sessionStorage.setItem('wallet_user', JSON.stringify(updatedUser));
      set({ user: updatedUser });
    }
  }
}));
