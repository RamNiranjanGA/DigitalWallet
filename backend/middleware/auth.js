import { getSupabaseClient } from '../config/supabase.js';

/**
 * Authentication middleware that verifies the Supabase JWT.
 * Attaches the verified user metadata and a token-scoped Supabase client to the request object.
 */
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Missing or invalid Authorization token',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Initialize a Supabase client scoped to this user token to enforce RLS
    const client = getSupabaseClient(token);
    
    // Validate session against Supabase Auth (safe, fetches user object and checks revocation)
    const { data: { user }, error } = await client.auth.getUser();

    if (error || !user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Invalid token session',
      });
    }

    // Attach details to request
    req.user = user;
    req.token = token;
    req.supabase = client; // Honors Row Level Security
    
    next();
  } catch (error) {
    console.error('Authentication middleware exception:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during authentication process',
    });
  }
};
