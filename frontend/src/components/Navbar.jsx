import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useWalletStore } from '../store/walletStore';
import { Wallet, Send, ArrowUpCircle, History, User, LogOut, RefreshCw } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const { wallet } = useWalletStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Wallet },
    { name: 'Send Money', path: '/send', icon: Send },
    { name: 'Top Up', path: '/topup', icon: ArrowUpCircle },
    { name: 'Transactions', path: '/transactions', icon: History },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-dark-800/80 bg-dark-950/80 backdrop-blur-glass">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2">
              <span className="rounded-lg bg-primary-600 p-2 text-white">
                <Wallet className="h-6 w-6" />
              </span>
              <span className="font-sans text-xl font-bold tracking-tight text-white sm:block">
                Apex<span className="text-primary-500">Wallet</span>
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:block">
            <div className="flex space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-primary-600/15 text-primary-400 border border-primary-500/25'
                        : 'text-slate-400 hover:bg-dark-900 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* User Status / Logout */}
          <div className="flex items-center gap-4">
            {/* Realtime Status Indicator */}
            <div className="flex items-center gap-1.5 rounded-full bg-dark-900/60 px-3 py-1 border border-dark-800 text-[11px] text-slate-400">
              <span className="pulse-dot h-2 w-2 rounded-full bg-accent-500 inline-block mr-1"></span>
              <span className="hidden sm:inline">Live Synced</span>
            </div>

            {/* Profile Dropdown / Username */}
            <div className="hidden items-center gap-2 xl:flex">
              <div className="text-right">
                <p className="text-xs text-slate-400">Logged in as</p>
                <p className="text-sm font-semibold text-slate-200">{user?.metadata?.name || 'User'}</p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg border border-dark-800/80 bg-dark-900/40 p-2 text-slate-400 hover:bg-red-950/20 hover:border-red-500/30 hover:text-red-400 transition-all duration-200"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline text-xs font-semibold">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex md:hidden border-t border-dark-800/40 py-2 justify-around overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-0.5 rounded-md p-1.5 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-primary-400' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
