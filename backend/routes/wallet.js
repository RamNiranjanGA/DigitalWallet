import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabaseAdmin } from '../config/supabase.js';
import { topupSchema, validateBody } from '../utils/validation.js';

const router = express.Router();

// Seed balance: 20000 cents = $200.00
const DEFAULT_SEED_BALANCE = 20000;

/**
 * @route   GET /api/wallet/balance
 * @desc    Fetch the logged-in user's wallet and balance (with on-the-fly auto-creation if missing)
 * @access  Private (RLS enforced)
 */
router.get('/balance', requireAuth, async (req, res, next) => {
  try {
    // Queries the wallet table using the user's RLS context
    let { data: wallet, error } = await req.supabase
      .from('wallets')
      .select('id, balance, currency, created_at, updated_at')
      .maybeSingle(); // maybeSingle returns null instead of throwing if row is absent

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    // Fail-safe auto creation if wallet doesn't exist
    if (!wallet) {
      console.log(`Wallet missing for user ${req.user.id}. Creating profile and wallet on-the-fly...`);

      // 1. Ensure Profile is created
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('id', req.user.id)
        .maybeSingle();

      if (!profile) {
        await supabaseAdmin
          .from('profiles')
          .insert({
            id: req.user.id,
            name: req.user.user_metadata?.name || 'User',
            email: req.user.email,
            phone: req.user.phone || null,
            username: req.user.user_metadata?.username || `user_${req.user.id.substring(0, 8)}`,
            kyc_status: 'unverified'
          });
      }

      // 2. Create Wallet with $200
      const { data: newWallet, error: createErr } = await supabaseAdmin
        .from('wallets')
        .insert({
          user_id: req.user.id,
          balance: DEFAULT_SEED_BALANCE,
          currency: 'USD'
        })
        .select()
        .single();

      if (createErr) {
        console.error('On-the-fly wallet creation error:', createErr);
        return res.status(500).json({ success: false, error: 'Failed to auto-create wallet.' });
      }

      wallet = newWallet;
    }

    return res.status(200).json({
      success: true,
      data: wallet,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/wallet/topup
 * @desc    Simulate top-up flow (mock payment gateway)
 * @access  Private
 */
router.post('/topup', requireAuth, validateBody(topupSchema), async (req, res, next) => {
  const { amount } = req.body;
  const userId = req.user.id;

  try {
    // 1. Get the user's wallet (including current balance for backup calculation)
    const { data: wallet, error: walletErr } = await req.supabase
      .from('wallets')
      .select('id, balance')
      .single();

    if (walletErr || !wallet) {
      return res.status(404).json({ success: false, error: 'Wallet not found.' });
    }

    const walletId = wallet.id;
    
    // Generate a unique transaction reference ID
    const transactionId = `TXN-TOPUP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Create a pending transaction record (using admin client to write to transactions)
    const { data: transaction, error: txErr } = await supabaseAdmin
      .from('transactions')
      .insert({
        id: transactionId,
        receiver_wallet_id: walletId,
        amount: amount,
        type: 'topup',
        status: 'pending',
        metadata: { gateway: 'mock_pay', description: 'Wallet top-up via simulator' },
      })
      .select()
      .single();

    if (txErr) {
      return res.status(500).json({ success: false, error: 'Failed to initiate transaction.' });
    }

    // Simulate 1.5 seconds payment gateway delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Determine success or failure (amount = 42000 cents always fails for developer testing)
    const isSuccess = amount !== 42000 && Math.random() < 0.95; 

    if (isSuccess) {
      // 1. Increment wallet balance using RPC
      const { error: rpcErr } = await supabaseAdmin.rpc(
        'topup_wallet_balance',
        { p_wallet_id: walletId, p_amount: amount }
      );

      // 2. Direct fallback update if RPC is missing
      if (rpcErr) {
        console.warn('RPC topup_wallet_balance failed. Falling back to direct admin update:', rpcErr.message);
        await supabaseAdmin
          .from('wallets')
          .update({ 
            balance: wallet.balance + amount,
            updated_at: new Date().toISOString()
          })
          .eq('id', walletId);
      }

      // 3. Update transaction status
      const { data: finalTx } = await supabaseAdmin
        .from('transactions')
        .update({ status: 'success', updated_at: new Date().toISOString() })
        .eq('id', transactionId)
        .select()
        .single();

      return res.status(200).json({
        success: true,
        message: 'Top-up completed successfully',
        data: {
          transaction: finalTx || { ...transaction, status: 'success' },
          walletId,
          amount,
        },
      });
    } else {
      // Mark transaction as failed
      const { data: finalTx } = await supabaseAdmin
        .from('transactions')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', transactionId)
        .select()
        .single();

      return res.status(400).json({
        success: false,
        error: 'Payment failed at the gateway simulator',
        data: {
          transaction: finalTx || { ...transaction, status: 'failed' },
        },
      });
    }
  } catch (error) {
    next(error);
  }
});

export default router;
