import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Wallet, Mail, Lock, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../config/supabase';

export default function ResetPassword() {
  const { resetPasswordRequest, updatePassword, loading } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    // Supabase redirects recovery links with hash params: #access_token=...&type=recovery
    const hash = location.hash || window.location.hash;
    if (hash && hash.includes('access_token=') && hash.includes('type=recovery')) {
      setIsRecoveryMode(true);
      
      // Parse the hash parameters to extract access_token and set the session in Supabase client.
      // This allows the user's client to make authenticated updates.
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      if (accessToken) {
        supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: '',
        }).catch(err => console.error("Error setting recovery session:", err));
      }
    }
  }, [location]);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    try {
      await resetPasswordRequest(email);
      setSuccess(true);
      setSuccessMessage('Reset link sent! Please check your email inbox.');
      toast.success('Reset email sent successfully!');
    } catch (err) {
      setError(err.message || 'Failed to send reset link.');
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      await updatePassword(password);
      setSuccess(true);
      setSuccessMessage('Password updated successfully! Redirecting to login...');
      toast.success('Password updated successfully!');
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-dark-950">
      <div className="w-full max-w-md space-y-8 glass-panel p-8 md:p-10 relative overflow-hidden">
        {/* Decorative Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-500 to-accent-500"></div>

        {/* Branding */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="rounded-2xl bg-primary-600 p-3 text-white shadow-lg shadow-primary-500/20">
            <Wallet className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white font-sans">
            {isRecoveryMode ? 'Set New Password' : 'Reset Password'}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {isRecoveryMode 
              ? 'Enter your new account password below' 
              : 'Enter your email to receive recovery instructions'}
          </p>
        </div>

        {/* Status Alerts */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="flex flex-col items-center justify-center text-center rounded-lg border border-accent-500/30 bg-accent-950/20 p-6 text-accent-400 space-y-2">
            <CheckCircle className="h-10 w-10 text-accent-500" />
            <p className="text-sm font-semibold">{successMessage}</p>
            {!isRecoveryMode && (
              <Link to="/login" className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300 pt-2 transition-colors">
                <ArrowLeft className="h-3 w-3" /> Back to Sign In
              </Link>
            )}
          </div>
        ) : (
          /* Form Switcher */
          isRecoveryMode ? (
            <form className="mt-6 space-y-5" onSubmit={handleUpdatePassword}>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                    <Lock className="h-5 w-5" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-3 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200 text-sm"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full justify-center rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 py-3 px-4 text-sm font-bold text-white hover:from-primary-500 hover:to-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 transition duration-150 disabled:opacity-50"
              >
                {loading ? 'Updating Password...' : 'Save New Password'}
              </button>
            </form>
          ) : (
            <form className="mt-6 space-y-5" onSubmit={handleRequestReset}>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                    <Mail className="h-5 w-5" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-3 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200 text-sm"
                    placeholder="name@example.com"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full justify-center rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 py-3 px-4 text-sm font-bold text-white hover:from-primary-500 hover:to-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 transition duration-150 disabled:opacity-50"
              >
                {loading ? 'Sending link...' : 'Send Recovery Link'}
              </button>

              <div className="text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <ArrowLeft className="h-3 w-3" /> Back to Sign In
                </Link>
              </div>
            </form>
          )
        )}
      </div>
    </div>
  );
}
