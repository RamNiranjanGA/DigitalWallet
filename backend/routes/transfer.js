import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { transferLimiter } from '../middleware/rateLimiter.js';
import { supabaseAdmin } from '../config/supabase.js';
import { transferSchema, validateBody } from '../utils/validation.js';

const router = express.Router();

// Configuration for P2P Transfer limits (in cents)
const MIN_TRANSFER_LIMIT = 10;      // $0.10
const MAX_TRANSFER_LIMIT = 50000;   // $500.00

/**
 * @route   GET /api/transfer/search
 * @desc    Search for recipient profile by email or username
 * @access  Private
 */
router.get('/search', requireAuth, async (req, res, next) => {
  const query = req.query.q;

  if (!query || query.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Query parameter "q" must be at least 2 characters long.',
    });
  }

  try {
    // Search profiles table excluding the current user
    const { data: profiles, error } = await req.supabase
      .from('profiles')
      .select('id, name, username, email, kyc_status')
      .or(`email.ilike.%${query}%,username.ilike.%${query}%`)
      .not('id', 'eq', req.user.id)
      .limit(10);

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      data: profiles,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/transfer/send
 * @desc    Initiate P2P transfer (Atomic transaction with PIN verification)
 * @access  Private (Rate limited)
 */
router.post('/send', requireAuth, transferLimiter, validateBody(transferSchema), async (req, res, next) => {
  const { recipient, amount, pin } = req.body;
  const senderId = req.user.id;

  // 1. Validate limits
  if (amount < MIN_TRANSFER_LIMIT) {
    return res.status(400).json({
      success: false,
      error: `Transfer amount must be at least $${(MIN_TRANSFER_LIMIT / 100).toFixed(2)} (${MIN_TRANSFER_LIMIT} cents).`,
    });
  }

  if (amount > MAX_TRANSFER_LIMIT) {
    return res.status(400).json({
      success: false,
      error: `Transfer amount cannot exceed $${(MAX_TRANSFER_LIMIT / 100).toFixed(2)} (${MAX_TRANSFER_LIMIT} cents).`,
    });
  }

  try {
    // 2. Verify Sender's Transaction PIN
    const { data: senderProfile } = await supabaseAdmin
      .from('profiles')
      .select('transaction_pin')
      .eq('id', senderId)
      .single();

    if (!senderProfile || !senderProfile.transaction_pin) {
      return res.status(400).json({
        success: false,
        error: 'No Transaction PIN configured. Please configure your PIN in Profile settings first.',
      });
    }

    if (senderProfile.transaction_pin !== pin) {
      return res.status(401).json({
        success: false,
        error: 'Incorrect transaction PIN code.',
      });
    }

    // 3. Resolve recipient: can search by exact email or exact username
    const { data: recipientProfile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('id, username, email')
      .or(`email.eq.${recipient},username.eq.${recipient}`)
      .single();

    if (profileErr || !recipientProfile) {
      return res.status(404).json({
        success: false,
        error: 'Recipient profile not found. Please double-check the email or username.',
      });
    }

    const receiverId = recipientProfile.id;

    if (senderId === receiverId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot transfer money to your own wallet.',
      });
    }

    // 4. Generate unique transaction IDs
    const transactionId = `TXN-P2P-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const referenceId = `REF-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;

    // 5. Call atomic transfer function via Postgres RPC
    const { error: transferErr } = await supabaseAdmin.rpc('transfer_money', {
      p_sender_id: senderId,
      p_receiver_id: receiverId,
      p_amount: amount,
      p_transaction_id: transactionId,
      p_reference_id: referenceId,
    });

    if (transferErr) {
      console.error('Atomic Transfer SQL Error:', transferErr);
      return res.status(400).json({
        success: false,
        error: transferErr.message || 'Transaction failed due to database execution error.',
      });
    }

    // 6. Fetch updated transaction details to return to user
    const { data: tx, error: getTxErr } = await supabaseAdmin
      .from('transactions')
      .select(`
        id,
        amount,
        type,
        status,
        reference_id,
        created_at,
        sender:sender_wallet_id (id, user_id),
        receiver:receiver_wallet_id (id, user_id)
      `)
      .eq('id', transactionId)
      .single();

    if (getTxErr) {
      console.error('Fetch new transaction error:', getTxErr);
    }

    let transactionDetails = null;
    if (tx) {
      const userIds = [];
      if (tx.sender?.user_id) userIds.push(tx.sender.user_id);
      if (tx.receiver?.user_id) userIds.push(tx.receiver.user_id);

      let profilesMap = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabaseAdmin
          .from('profiles')
          .select('id, name, username, email')
          .in('id', userIds);
        if (profiles) {
          profiles.forEach(p => { profilesMap[p.id] = p; });
        }
      }

      transactionDetails = {
        id: tx.id,
        amount: tx.amount,
        type: tx.type,
        status: tx.status,
        reference_id: tx.reference_id,
        created_at: tx.created_at,
        sender: tx.sender ? {
          id: tx.sender.id,
          profiles: tx.sender.user_id ? {
            name: profilesMap[tx.sender.user_id]?.name,
            username: profilesMap[tx.sender.user_id]?.username,
            email: profilesMap[tx.sender.user_id]?.email
          } : null
        } : null,
        receiver: tx.receiver ? {
          id: tx.receiver.id,
          profiles: tx.receiver.user_id ? {
            name: profilesMap[tx.receiver.user_id]?.name,
            username: profilesMap[tx.receiver.user_id]?.username,
            email: profilesMap[tx.receiver.user_id]?.email
          } : null
        } : null
      };
    }

    return res.status(200).json({
      success: true,
      message: 'Transfer completed successfully',
      data: transactionDetails,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
