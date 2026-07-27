import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWalletStore } from '../store/walletStore';
import { api } from '../utils/api';
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Calendar, Filter, X, Eye, ChevronLeft, ChevronRight, FileText, CheckCircle2, Clock, AlertCircle, Loader2 } from 'lucide-react';

export default function Transactions() {
  const { transactions, pagination, loadingTransactions, fetchTransactions } = useWalletStore();
  const navigate = useNavigate();

  // Filters State
  const [type, setType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  // Selected Transaction for Details Modal
  const [selectedTx, setSelectedTx] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    const filters = {};
    if (type) filters.type = type;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    fetchTransactions(page, filters).catch(() => {});
  }, [fetchTransactions, page, type, startDate, endDate]);

  const handleClearFilters = () => {
    setType('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const handleViewDetails = async (id) => {
    setLoadingDetails(true);
    try {
      const response = await api(`/transactions/${id}`);
      setSelectedTx(response.data);
    } catch (err) {
      console.error('Error fetching transaction details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-accent-500" />;
      case 'failed':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-500 animate-pulse" />;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'success':
        return 'bg-accent-500/10 text-accent-400 border border-accent-500/20';
      case 'failed':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      default:
        return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors font-semibold"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Dashboard
        </button>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">Transaction History</h1>
        <p className="text-xs text-slate-400">View and audit all inbound and outbound transactions</p>
      </div>

      {/* Filters Card */}
      <div className="glass-panel p-5 grid gap-4 sm:grid-cols-4 items-end">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Transaction Type
          </label>
          <select
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
            className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3 py-2 text-xs text-slate-200 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="">All Types</option>
            <option value="topup">Top-ups</option>
            <option value="transfer">P2P Transfers</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3 py-2 text-xs text-slate-200 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            className="block w-full rounded-xl border border-dark-800 bg-dark-950/60 px-3 py-2 text-xs text-slate-200 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>

        <button
          type="button"
          onClick={handleClearFilters}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-dark-800 bg-dark-900/60 py-2.5 text-xs font-bold text-slate-400 hover:bg-dark-900 hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" /> Clear Filters
        </button>
      </div>

      {/* Table Feed */}
      <div className="glass-panel overflow-hidden">
        {loadingTransactions ? (
          <div className="py-20 flex justify-center items-center gap-2 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">
            No transactions match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-dark-950/40">
                  <th className="py-4 px-6">ID & Date</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6">Recipient/Sender</th>
                  <th className="py-4 px-6">Amount</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-800/40 text-slate-200">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-dark-900/20 transition-colors">
                    {/* ID & Date */}
                    <td className="py-3.5 px-6">
                      <p className="text-xs font-bold font-mono">{tx.id.substring(0, 15)}...</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(tx.createdAt).toLocaleDateString()} &bull; {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </td>

                    {/* Type */}
                    <td className="py-3.5 px-6 text-xs capitalize font-semibold">
                      {tx.type}
                    </td>

                    {/* Counterparty */}
                    <td className="py-3.5 px-6 text-xs text-slate-300">
                      {tx.counterparty?.name || 'Self'}
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-6 font-bold text-xs">
                      <span className={tx.direction === 'credit' ? 'text-accent-400' : 'text-slate-300'}>
                        {tx.direction === 'credit' ? '+' : '-'}${((tx.amount) / 100).toFixed(2)}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-6">
                      <span className={`text-[9px] font-bold uppercase rounded-md px-1.5 py-0.5 ${getStatusBadge(tx.status)}`}>
                        {tx.status}
                      </span>
                    </td>

                    {/* View details */}
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleViewDetails(tx.id)}
                        className="rounded-lg p-1.5 hover:bg-dark-800/80 text-primary-400 hover:text-primary-300 transition-colors"
                        title="View Receipt"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Card */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-dark-800/50 p-4 bg-dark-950/20">
            <span className="text-xs text-slate-400">
              Page <span className="font-bold text-slate-200">{pagination.page}</span> of{' '}
              <span className="font-bold text-slate-200">{pagination.totalPages}</span>
            </span>

            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="flex items-center gap-1 rounded-lg border border-dark-800 bg-dark-900 px-3 py-1.5 text-xs text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="flex items-center gap-1 rounded-lg border border-dark-800 bg-dark-900 px-3 py-1.5 text-xs text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal overlay */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-dark-800 bg-dark-950 p-6 shadow-premium">
            {/* Header / Close */}
            <div className="flex items-center justify-between border-b border-dark-800 pb-3 mb-4">
              <h3 className="text-md font-bold text-white">Transaction Details</h3>
              <button
                onClick={() => setSelectedTx(null)}
                className="rounded-lg p-1 hover:bg-dark-900 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Receipt Summary */}
            <div className="flex flex-col items-center justify-center text-center py-4 bg-dark-900/30 rounded-xl border border-dark-900 mb-6">
              <div className="mb-2">
                {getStatusIcon(selectedTx.status)}
              </div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Amount Transferred
              </h4>
              <p className={`text-2xl font-extrabold mt-0.5 ${selectedTx.direction === 'credit' ? 'text-accent-400' : 'text-slate-100'}`}>
                {selectedTx.direction === 'credit' ? '+' : '-'}${((selectedTx.amount) / 100).toFixed(2)}
              </p>
              <span className={`inline-block text-[9px] font-bold uppercase rounded px-2 py-0.5 mt-2 ${getStatusBadge(selectedTx.status)}`}>
                {selectedTx.status}
              </span>
            </div>

            {/* Receipt Details */}
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between border-b border-dark-800/40 pb-2">
                <span className="text-slate-400">Reference ID:</span>
                <span className="font-mono text-slate-200 font-bold">{selectedTx.referenceId || 'N/A'}</span>
              </div>
              <div className="flex justify-between border-b border-dark-800/40 pb-2">
                <span className="text-slate-400">Transaction ID:</span>
                <span className="font-mono text-slate-200 truncate max-w-[200px]">{selectedTx.id}</span>
              </div>
              <div className="flex justify-between border-b border-dark-800/40 pb-2">
                <span className="text-slate-400">Transaction Type:</span>
                <span className="font-semibold capitalize text-slate-200">{selectedTx.type}</span>
              </div>
              <div className="flex justify-between border-b border-dark-800/40 pb-2">
                <span className="text-slate-400">Counterparty:</span>
                <span className="font-semibold text-slate-200">
                  {selectedTx.counterparty?.name || 'Self (Wallet)'}
                  {selectedTx.counterparty?.username && ` (@${selectedTx.counterparty.username})`}
                </span>
              </div>
              <div className="flex justify-between border-b border-dark-800/40 pb-2">
                <span className="text-slate-400">Executed At:</span>
                <span className="text-slate-200 font-semibold">{new Date(selectedTx.createdAt).toLocaleString()}</span>
              </div>
            </div>

            {/* Timeline */}
            <div className="mt-6 pt-4 border-t border-dark-800">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                Processing Timeline
              </h4>
              <div className="space-y-4">
                {selectedTx.timeline?.map((step, idx) => (
                  <div key={idx} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`h-2.5 w-2.5 rounded-full ${
                        step.status === 'failed' ? 'bg-red-500' : 'bg-accent-500'
                      }`}></div>
                      {idx < selectedTx.timeline.length - 1 && (
                        <div className="w-0.5 h-6 bg-dark-800"></div>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-slate-200 leading-none">{step.title}</p>
                      <p className="text-[9px] text-slate-500 mt-1">
                        {new Date(step.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
