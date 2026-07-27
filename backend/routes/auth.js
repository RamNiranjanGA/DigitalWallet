import express from 'express';
import { getSupabaseClient } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import {
  signupSchema,
  loginSchema,
  resetPasswordRequestSchema,
  updatePasswordSchema,
  validateBody,
} from '../utils/validation.js';

const router = express.Router();

/**
 * @route   POST /api/auth/signup
 * @desc    Sign up a new user and auto-create profile & wallet via DB trigger
 * @access  Public
 */
router.post('/signup', validateBody(signupSchema), async (req, res, next) => {
  const { email, password, name, phone, username } = req.body;

  try {
    const supabase = getSupabaseClient();
    
    // Automatically generate username from email prefix (e.g., sahit from sahit@gmail.com)
    const emailPrefix = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '');
    const finalUsername = username || `${emailPrefix}_${Math.floor(1000 + Math.random() * 9000)}`;

    // Register user with Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      phone, // sets the official user phone number
      options: {
        data: {
          name,
          username: finalUsername,
        },
      },
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account (if enabled).',
      data: {
        user: {
          id: data.user.id,
          email: data.user.email,
          phone: data.user.phone,
          metadata: data.user.user_metadata,
        },
        session: data.session,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Log in a user and return the JWT session
 * @access  Public
 */
router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  const { email, password } = req.body;
  console.log('Login Request Body:', { email, password });

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Supabase Login Error:', error.message, error);
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token: data.session.access_token,
        user: {
          id: data.user.id,
          email: data.user.email,
          phone: data.user.phone,
          metadata: data.user.user_metadata,
        },
        expiresAt: data.session.expires_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/auth/logout
 * @desc    Sign out a user
 * @access  Public (Does not strictly need requireAuth to complete)
 */
router.post('/logout', async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const supabase = getSupabaseClient(token);
    await supabase.auth.signOut();
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/auth/reset-password-request
 * @desc    Request a password reset email
 * @access  Public
 */
router.post('/reset-password-request', validateBody(resetPasswordRequestSchema), async (req, res, next) => {
  const { email } = req.body;

  try {
    const supabase = getSupabaseClient();
    // In production, configure redirectUrl appropriately
    const redirectUrl = req.headers.origin 
      ? `${req.headers.origin}/reset-password`
      : 'http://localhost:5173/reset-password';

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset instructions have been sent to your email.',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/auth/update-password
 * @desc    Update password (authenticated, e.g., when clicking reset link)
 * @access  Private
 */
router.post('/update-password', requireAuth, validateBody(updatePasswordSchema), async (req, res, next) => {
  const { password } = req.body;

  try {
    const { error } = await req.supabase.auth.updateUser({
      password,
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(200).json({
      success: true,
      message: 'Password has been updated successfully.',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
