import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Layout and routing guards
import Layout from './components/Layout';

// Public views
import Login from './pages/Login';
import Signup from './pages/Signup';
import ResetPassword from './pages/ResetPassword';

// Protected views
import Dashboard from './pages/Dashboard';
import TopUp from './pages/TopUp';
import SendMoney from './pages/SendMoney';
import Transactions from './pages/Transactions';
import Profile from './pages/Profile';

export default function App() {
  return (
    <BrowserRouter>
      {/* Premium custom toaster styled to fit dark glassmorphism layout */}
      <Toaster
        position="top-right"
        toastOptions={{
          className: 'bg-dark-900 border border-dark-800 text-slate-100 rounded-xl text-sm font-sans px-4 py-3 backdrop-blur-md shadow-glass',
          duration: 4000,
          style: {
            background: '#202938',
            color: '#f8fafc',
            border: '1px solid rgba(73, 85, 106, 0.4)',
          },
          success: {
            iconTheme: {
              primary: '#22c55e',
              secondary: '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#ffffff',
            },
          },
        }}
      />
      
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ResetPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected Routes (enforce sessions & subscribe to Realtime balance/updates) */}
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/topup" element={<TopUp />} />
          <Route path="/send" element={<SendMoney />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Catch-all redirect to Dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
