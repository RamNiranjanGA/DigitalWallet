import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

/**
 * @route   GET /api/transactions
 * @desc    Fetch paginated list of transactions with filtering options (RLS-bypass for joins, filtered in query)
 * @access  Private
 */
router.get('/', requireAuth, async (req, res, next) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const type = req.query.type; // 'topup' or 'transfer'
  const startDate = req.query.startDate; // YYYY-MM-DD
  const endDate = req.query.endDate; // YYYY-MM-DD

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  try {
    // 1. Fetch user's wallet ID using user-scoped client
    const { data: wallet, error: walletErr } = await req.supabase
      .from('wallets')
      .select('id')
      .single();

    if (walletErr || !wallet) {
      return res.status(404).json({ success: false, error: 'Wallet not found.' });
    }

    const walletId = wallet.id;

    // 2. Build the query using supabaseAdmin to allow joining details of sender/receiver 
    // profiles without RLS stripping them out. We explicitly filter to the user's wallet.
    let query = supabaseAdmin
      .from('transactions')
      .select(`
        id,
        amount,
        type,
        status,
        reference_id,
        created_at,
        metadata,
        sender_wallet_id,
        receiver_wallet_id,
        sender:sender_wallet_id (id, user_id),
        receiver:receiver_wallet_id (id, user_id)
      `, { count: 'exact' });

    // Filter to only include transactions involving this user's wallet
    query = query.or(`sender_wallet_id.eq.${walletId},receiver_wallet_id.eq.${walletId}`);

    // Apply type filters
    if (type === 'topup' || type === 'transfer') {
      query = query.eq('type', type);
    }

    if (startDate) {
      query = query.gte('created_at', new Date(startDate).toISOString());
    }

    if (endDate) {
      const endDateTime = new Date(endDate);
      endDateTime.setHours(23, 59, 59, 999);
      query = query.lte('created_at', endDateTime.toISOString());
    }

    // Sort by created_at descending, paginate
    query = query
      .order('created_at', { ascending: false })
      .range(from, to);

    const { data: transactions, count, error } = await query;

    if (error) {
      console.error('Fetch transactions error:', error);
      return res.status(400).json({ success: false, error: error.message });
    }

    // Get unique user IDs of all senders and receivers to fetch profiles separately
    const userIds = new Set();
    transactions.forEach(tx => {
      if (tx.sender?.user_id) userIds.add(tx.sender.user_id);
      if (tx.receiver?.user_id) userIds.add(tx.receiver.user_id);
    });

    let profilesMap = {};
    if (userIds.size > 0) {
      const { data: profiles, error: profilesErr } = await supabaseAdmin
        .from('profiles')
        .select('id, name, username, email')
        .in('id', Array.from(userIds));

      if (profilesErr) {
        console.error('Fetch transaction profiles error:', profilesErr);
      } else if (profiles) {
        profiles.forEach(p => {
          profilesMap[p.id] = p;
        });
      }
    }

    // Format the transactions to identify credit vs debit from this user's perspective
    const formattedTransactions = transactions.map((tx) => {
      const isSender = tx.sender_wallet_id === walletId;
      const displayType = tx.type === 'topup' 
        ? 'credit' 
        : (isSender ? 'debit' : 'credit');

      // Determine counterparty details
      let counterparty = null;
      if (tx.type === 'transfer') {
        const otherPartyUserId = isSender ? tx.receiver?.user_id : tx.sender?.user_id;
        const profile = otherPartyUserId ? profilesMap[otherPartyUserId] : null;
        if (profile) {
          counterparty = {
            name: profile.name,
            username: profile.username,
            email: profile.email,
          };
        } else {
          counterparty = { name: 'Unknown User' };
        }
      } else {
        counterparty = { name: 'Self (Top-up)' };
      }

      return {
        id: tx.id,
        amount: tx.amount,
        type: tx.type,
        direction: displayType,
        status: tx.status,
        referenceId: tx.reference_id,
        createdAt: tx.created_at,
        metadata: tx.metadata,
        counterparty,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        transactions: formattedTransactions,
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/transactions/:id
 * @desc    Get full details for a single transaction (with security checks)
 * @access  Private
 */
router.get('/:id', requireAuth, async (req, res, next) => {
  const transactionId = req.params.id;

  try {
    // 1. Fetch user's wallet to check ownership boundaries
    const { data: wallet } = await req.supabase
      .from('wallets')
      .select('id')
      .single();

    const walletId = wallet?.id;

    if (!walletId) {
      return res.status(404).json({ success: false, error: 'User wallet not found.' });
    }

    // 2. Query via administrative client to pull nested profile fields securely
    const { data: tx, error } = await supabaseAdmin
      .from('transactions')
      .select(`
        id,
        amount,
        type,
        status,
        reference_id,
        metadata,
        created_at,
        updated_at,
        sender_wallet_id,
        receiver_wallet_id,
        sender:sender_wallet_id (id, user_id),
        receiver:receiver_wallet_id (id, user_id)
      `)
      .eq('id', transactionId)
      .single();

    if (error || !tx) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found.',
      });
    }

    // Enforce ownership: transaction must involve the logged-in user's wallet
    const isSender = tx.sender_wallet_id === walletId;
    const isReceiver = tx.receiver_wallet_id === walletId;

    if (!isSender && !isReceiver) {
      return res.status(403).json({
        success: false,
        error: 'Access Denied: You do not have permission to view this transaction receipt.',
      });
    }

    const direction = tx.type === 'topup' 
      ? 'credit' 
      : (isSender ? 'debit' : 'credit');

    // Create a status timeline for details view
    const timeline = [
      { status: 'initiated', timestamp: tx.created_at, title: 'Transaction Initiated' },
    ];
    if (tx.status === 'success') {
      timeline.push({ status: 'success', timestamp: tx.updated_at || tx.created_at, title: 'Completed Successfully' });
    } else if (tx.status === 'failed') {
      timeline.push({ status: 'failed', timestamp: tx.updated_at || tx.created_at, title: 'Transaction Failed' });
    } else {
      timeline.push({ status: 'pending', timestamp: tx.created_at, title: 'Processing Payment' });
    }

    // Fetch counterparty profile
    let counterparty = null;
    if (tx.type === 'transfer') {
      const otherPartyUserId = isSender ? tx.receiver?.user_id : tx.sender?.user_id;
      if (otherPartyUserId) {
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('name, username, email')
          .eq('id', otherPartyUserId)
          .single();
        if (profile) {
          counterparty = {
            name: profile.name,
            username: profile.username,
            email: profile.email,
          };
        }
      }
      if (!counterparty) {
        counterparty = { name: 'Unknown User', username: 'unknown', email: '' };
      }
    } else {
      counterparty = { name: 'Self (Top-up)', username: 'self', email: req.user.email };
    }

    return res.status(200).json({
      success: true,
      data: {
        id: tx.id,
        amount: tx.amount,
        type: tx.type,
        direction,
        status: tx.status,
        referenceId: tx.reference_id,
        metadata: tx.metadata,
        createdAt: tx.created_at,
        updatedAt: tx.updated_at,
        counterparty,
        timeline,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
