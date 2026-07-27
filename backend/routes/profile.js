import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { profileUpdateSchema, kycSchema, validateBody } from '../utils/validation.js';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

/**
 * @route   GET /api/profile
 * @desc    Get the current user's profile details
 * @access  Private (RLS enforced)
 */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { data: profile, error } = await req.supabase
      .from('profiles')
      .select('id, name, email, phone, username, transaction_pin, kyc_status, created_at, updated_at')
      .single();

    if (error) {
      return res.status(404).json({ success: false, error: 'Profile not found.' });
    }

    // Determine if the user has already set up a PIN (without returning the plain pin for security)
    const hasPin = !!profile.transaction_pin;

    return res.status(200).json({
      success: true,
      data: {
        ...profile,
        transaction_pin: undefined, // Hide the actual pin from standard GET responses
        hasPin,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/profile
 * @desc    Update profile details (name and/or phone)
 * @access  Private (RLS enforced)
 */
router.put('/', requireAuth, validateBody(profileUpdateSchema), async (req, res, next) => {
  const { name, phone } = req.body;
  const updates = {};
  
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  updates.updated_at = new Date().toISOString();

  if (Object.keys(updates).length <= 1) {
    return res.status(400).json({ success: false, error: 'No valid update fields provided.' });
  }

  try {
    const { data: profile, error } = await req.supabase
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, name, email, phone, username, transaction_pin, kyc_status, created_at, updated_at')
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        ...profile,
        transaction_pin: undefined,
        hasPin: !!profile.transaction_pin,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/profile/set-pin
 * @desc    Assign user transaction PIN
 * @access  Private
 */
router.post('/set-pin', requireAuth, async (req, res, next) => {
  const { pin } = req.body;

  if (!pin || !/^\d{4}$/.test(pin)) {
    return res.status(400).json({
      success: false,
      error: 'Transaction PIN must be exactly 4 numeric digits.',
    });
  }

  try {
    // Write using admin client
    const { error } = await supabaseAdmin
      .from('profiles')
      .update({
        transaction_pin: pin,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.user.id);

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      message: 'Transaction PIN configured successfully.',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/profile/verify-pin
 * @desc    Validate user transaction PIN (to reveal balance or confirm actions)
 * @access  Private
 */
router.post('/verify-pin', requireAuth, async (req, res, next) => {
  const { pin } = req.body;

  if (!pin) {
    return res.status(400).json({
      success: false,
      error: 'Transaction PIN is required.',
    });
  }

  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('transaction_pin')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      return res.status(404).json({ success: false, error: 'Profile not found.' });
    }

    if (!profile.transaction_pin) {
      return res.status(400).json({
        success: false,
        error: 'No Transaction PIN set up. Please configure a PIN first.',
      });
    }

    if (profile.transaction_pin !== pin) {
      return res.status(400).json({
        success: false,
        error: 'Incorrect security PIN code.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'PIN verified successfully.',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/profile/kyc
 * @desc    Submit KYC verification documents (simulated approval)
 * @access  Private (Auto-approves for MVP)
 */
router.post('/kyc', requireAuth, validateBody(kycSchema), async (req, res, next) => {
  const { documentType, documentNumber } = req.body;

  try {
    // 1. Simulating doc check latency
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 2. Perform the update to 'verified' using admin client 
    // to simulate a background compliance processor approval
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .update({
        kyc_status: 'verified',
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.user.id)
      .select('id, name, email, phone, username, transaction_pin, kyc_status, created_at, updated_at')
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      message: 'KYC documents verified successfully.',
      data: {
        profile: {
          ...profile,
          transaction_pin: undefined,
          hasPin: !!profile.transaction_pin,
        },
        submittedDocument: {
          type: documentType,
          number: documentNumber.length > 4 
            ? '*'.repeat(documentNumber.length - 4) + documentNumber.slice(-4)
            : '****',
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
