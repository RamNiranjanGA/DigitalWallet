import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Wallet, User, Mail, Lock, Phone, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Signup() {
  const { signup, loading } = useAuthStore();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validations
    if (!formData.name || !formData.email || !formData.phone || !formData.password) {
      setError('Please fill in all fields.');
      return;
    }

    if (!/^\+?[1-9]\d{1,14}$/.test(formData.phone)) {
      setError('Phone number must be in E.164 format (e.g. +1234567890).');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      // Pass undefined for username so backend generates it automatically based on email prefix
      await signup(
        formData.email,
        formData.password,
        formData.name,
        formData.phone,
        undefined
      );
      setSuccess(true);
      toast.success('Registration successful!');
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.message || 'Registration failed. Try again.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-dark-950">
      <div className="w-full max-w-md space-y-8 glass-panel p-8 md:p-10 relative overflow-hidden">
        {/* Decorative Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-500 to-accent-500"></div>

        {/* Brand Logo */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="rounded-2xl bg-primary-600 p-3 text-white shadow-lg shadow-primary-500/20">
            <Wallet className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white font-sans">
            Apex<span className="text-primary-500">Wallet</span>
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Create an account to start managing your wallet
          </p>
        </div>

        {/* Status Messages */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="flex flex-col items-center justify-center text-center rounded-lg border border-accent-500/30 bg-accent-950/20 p-6 text-accent-400 space-y-2">
            <CheckCircle className="h-10 w-10 text-accent-500 animate-pulse" />
            <h3 className="font-bold text-lg">Registration Successful</h3>
            <p className="text-xs text-slate-400">
              Account created successfully! Redirecting you to login...
            </p>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-3.5">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200 text-sm"
                    placeholder="John Doe"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                    <Phone className="h-4 w-4" />
                  </div>
                  <input
                    name="phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200 text-sm"
                    placeholder="+1234567890"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200 text-sm"
                    placeholder="name@example.com"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition duration-200 text-sm"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex w-full justify-center rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 py-3 px-4 text-sm font-bold text-white hover:from-primary-500 hover:to-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 active:scale-[0.98] transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none"
              >
                {loading ? 'Registering...' : 'Create Account'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 text-center text-sm">
          <span className="text-slate-400">Already have an account? </span>
          <Link
            to="/login"
            className="font-semibold text-primary-400 hover:text-primary-300 transition-colors"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
