import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { api } from '../utils/api';
import { User, ShieldAlert, ShieldCheck, Mail, Smartphone, HelpCircle, Save, FileText, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateLocalUserMetadata } = useAuthStore();
  const navigate = useNavigate();

  // Profile Form state
  const [name, setName] = useState(user?.metadata?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [kycStatus, setKycStatus] = useState('unverified');

  // KYC form state
  const [docType, setDocType] = useState('NATIONAL_ID');
  const [docNumber, setDocNumber] = useState('');
  
  const [updating, setUpdating] = useState(false);
  const [submittingKyc, setSubmittingKyc] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Fetch latest profile state from backend
    const loadProfile = async () => {
      try {
        const response = await api('/profile');
        const p = response.data;
        setName(p.name);
        setPhone(p.phone || '');
        setKycStatus(p.kyc_status);
      } catch (err) {
        console.error('Failed to load profile:', err);
      }
    };
    loadProfile();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!name || !phone) {
      setError('Name and phone number are required.');
      return;
    }

    if (!/^\+?[1-9]\d{1,14}$/.test(phone)) {
      setError('Phone number must be in E.164 format (e.g. +1234567890).');
      return;
    }

    setUpdating(true);
    try {
      const response = await api('/profile', {
        method: 'PUT',
        body: { name, phone },
      });
      // Update local storage and zustand session state
      updateLocalUserMetadata(name, phone);
      toast.success('Profile details updated!');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSubmitKyc = async (e) => {
    e.preventDefault();
    setError('');

    if (!docNumber || docNumber.trim().length < 5) {
      setError('Document number must be at least 5 characters.');
      return;
    }

    setSubmittingKyc(true);
    try {
      const response = await api('/profile/kyc', {
        body: { documentType: docType, documentNumber: docNumber },
      });
      setKycStatus(response.data.profile.kyc_status);
      toast.success('KYC verified successfully (simulated auto-approval)!');
    } catch (err) {
      setError(err.message || 'KYC submission failed.');
    } finally {
      setSubmittingKyc(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">Profile Settings</h1>
        <p className="text-xs text-slate-400">Manage your profile details and verify your identity</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-400">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Card: Profile Details */}
        <div className="glass-panel p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-primary-500"></div>

          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
            <User className="h-4 w-4 text-primary-400" /> Account Details
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3.5 py-2.5 text-sm text-slate-200 focus:border-primary-500 focus:outline-none"
                disabled={updating}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Username
              </label>
              <input
                type="text"
                value={user?.metadata?.username || ''}
                readOnly
                className="block w-full rounded-xl border border-dark-800 bg-dark-900 px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed outline-none"
              />
              <p className="text-[10px] text-slate-500 mt-1">Username cannot be changed after registration.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="block w-full rounded-xl border border-dark-800 bg-dark-900 px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Phone Number (E.164 format)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(''); }}
                placeholder="+1234567890"
                className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3.5 py-2.5 text-sm text-slate-200 focus:border-primary-500 focus:outline-none"
                disabled={updating}
              />
            </div>

            <button
              type="submit"
              disabled={updating}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-500 transition-colors disabled:opacity-50"
            >
              {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </form>
        </div>

        {/* Right Card: KYC Verification */}
        <div className="glass-panel p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-accent-500"></div>

          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent-400" /> KYC Identity Verification
          </h3>

          {kycStatus === 'verified' ? (
            /* Verified Screen */
            <div className="flex flex-col items-center justify-center text-center py-8 space-y-3">
              <div className="rounded-full bg-accent-500/10 p-4 text-accent-400">
                <ShieldCheck className="h-12 w-12" />
              </div>
              <h4 className="text-base font-bold text-slate-200">KYC Status: Verified</h4>
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                Thank you! Your identity has been successfully validated. You have unlocked unlimited transaction limits.
              </p>
            </div>
          ) : (
            /* Submission Form */
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3 text-xs text-yellow-400">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Identity Verification Required</p>
                  <p className="mt-0.5 leading-relaxed">
                    Verify your identity to increase send/receive limits and unlock premium wallet features.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitKyc} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Document Type
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3.5 py-2.5 text-xs text-slate-200 focus:border-primary-500 focus:outline-none"
                    disabled={submittingKyc}
                  >
                    <option value="NATIONAL_ID">National Identity Card (ID)</option>
                    <option value="PASSPORT">International Passport</option>
                    <option value="DRIVERS_LICENSE">Driver's License</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Document Number
                  </label>
                  <input
                    type="text"
                    required
                    value={docNumber}
                    onChange={(e) => { setDocNumber(e.target.value); setError(''); }}
                    placeholder="Enter document reference number"
                    className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3.5 py-2.5 text-sm text-slate-200 focus:border-primary-500 focus:outline-none"
                    disabled={submittingKyc}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingKyc}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-accent-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-accent-500 transition-colors disabled:opacity-50"
                >
                  {submittingKyc ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  Submit & Verify Instantly
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
